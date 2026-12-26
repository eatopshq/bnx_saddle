// Saddle-builder pricing that the admin can edit without a deploy.
//
// data/builderConfig.js stays the baseline. What the admin changes is stored as a
// small "overrides" document in site_settings (key: builder_overrides) and merged on
// top of the baseline, so both the customer-facing builder and the order endpoint
// (which re-prices every order) always read the same effective config.
//
// overrides = {
//   leadTime?: string,
//   styles?:  { [styleId]: { basePrice } },
//   options?: { [stepId]: { [optionValue]: { price?, title?, desc?, hidden? } } },
//   custom?:  { [stepId]: [{ value, title?, desc?, price? }] },
// }
import { builderConfig as BASE } from '../data/builderConfig.js'
import { supabase } from './supabase.js'
import { isMissingTable } from './db.js'

export const OVERRIDES_KEY = 'builder_overrides'
const CACHE_MS = 15 * 1000
const MAX_PRICE = 100000
const ADDABLE_INPUTS = new Set(['cards', 'chips'])

let cache = { at: 0, overrides: null }
export const invalidateBuilderCache = () => {
  cache = { at: 0, overrides: null }
}

/** Every option of a step, de-duplicated by value (steps can list options per style). */
export function allOptionsOf(step) {
  const seen = new Map()
  for (const o of step.options || []) seen.set(o.value, o)
  for (const list of Object.values(step.optionsByStyle || {})) for (const o of list) if (!seen.has(o.value)) seen.set(o.value, o)
  return [...seen.values()]
}

export const isEditableStep = (step) => step.input !== 'text' && step.input !== 'textarea' && allOptionsOf(step).length > 0
export const canAddTo = (step) => ADDABLE_INPUTS.has(step.input) && Array.isArray(step.options)

export function applyOverrides(base, ov = {}) {
  const cfg = structuredClone(base)
  if (typeof ov.leadTime === 'string' && ov.leadTime.trim()) cfg.leadTime = ov.leadTime.trim()
  for (const style of cfg.styles) {
    const p = ov.styles?.[style.id]?.basePrice
    if (Number.isFinite(p)) style.basePrice = p
  }
  for (const step of cfg.steps) {
    const so = ov.options?.[step.id] || {}
    const patch = (o) => {
      const p = so[o.value]
      if (!p) return o
      const n = { ...o }
      if (p.title !== undefined) n.title = p.title
      if (p.desc !== undefined) n.desc = p.desc
      if (p.price !== undefined) {
        if (p.price > 0) {
          n.price = p.price
          delete n.standard
        } else {
          delete n.price
        }
      }
      return n
    }
    const shown = (o) => !so[o.value]?.hidden
    if (step.options) {
      const added = (ov.custom?.[step.id] || []).map((c) => ({
        value: c.value,
        ...(c.title ? { title: c.title } : {}),
        ...(c.desc ? { desc: c.desc } : {}),
        ...(c.price > 0 ? { price: c.price } : {}),
        custom: true,
      }))
      step.options = [...step.options.map(patch), ...added].filter(shown)
    }
    if (step.optionsByStyle) {
      for (const [styleId, list] of Object.entries(step.optionsByStyle)) step.optionsByStyle[styleId] = list.map(patch).filter(shown)
    }
  }
  return cfg
}

async function readOverrides() {
  if (!supabase) return { overrides: {}, needsMigration: false }
  try {
    const { data, error } = await supabase.from('site_settings').select('value').eq('key', OVERRIDES_KEY).maybeSingle()
    if (error) return { overrides: {}, needsMigration: isMissingTable(error) }
    return { overrides: data?.value && typeof data.value === 'object' ? data.value : {}, needsMigration: false }
  } catch {
    return { overrides: {}, needsMigration: false }
  }
}

export async function getOverrides() {
  if (Date.now() - cache.at < CACHE_MS && cache.overrides) return cache.overrides
  const { overrides, needsMigration } = await readOverrides()
  cache = { at: Date.now(), overrides }
  return needsMigration ? { ...overrides } : overrides
}

/** The config customers see and orders are priced against. */
export async function getBuilderConfig() {
  const ov = await getOverrides()
  try {
    return applyOverrides(BASE, ov)
  } catch {
    return BASE // a malformed document must never take the builder down
  }
}

export async function readOverridesForAdmin() {
  return readOverrides()
}

export async function saveOverrides(overrides) {
  if (!supabase) return { error: { message: 'Database not configured' } }
  const empty = !overrides || Object.keys(overrides).length === 0
  const result = empty
    ? await supabase.from('site_settings').delete().eq('key', OVERRIDES_KEY)
    : await supabase.from('site_settings').upsert({ key: OVERRIDES_KEY, value: overrides, updated_at: new Date().toISOString() }, { onConflict: 'key' })
  invalidateBuilderCache()
  return result
}

const num = (v) => (v === null || v === '' || v === undefined ? NaN : Number(v))
const clean = (v, max) => String(v ?? '').trim().slice(0, max)

/** Validates the admin's edits against the baseline and keeps only real differences. */
export function sanitizeOverrides(base, input) {
  if (!input || typeof input !== 'object') return { error: 'Nothing to save.' }
  const out = {}

  if (input.leadTime !== undefined) {
    const lt = clean(input.leadTime, 40)
    if (lt && lt !== base.leadTime) out.leadTime = lt
  }

  for (const style of base.styles) {
    const raw = input.styles?.[style.id]?.basePrice
    if (raw === undefined || raw === null || raw === '') continue
    const p = num(raw)
    if (!Number.isFinite(p) || p < 0 || p > MAX_PRICE) return { error: `Enter a valid base price for ${style.name}.` }
    if (p !== style.basePrice) (out.styles ||= {})[style.id] = { basePrice: Math.round(p * 100) / 100 }
  }

  for (const step of base.steps) {
    if (!isEditableStep(step)) continue
    const stepIn = input.options?.[step.id]
    for (const o of allOptionsOf(step)) {
      const p = stepIn?.[o.value]
      if (!p || typeof p !== 'object') continue
      const diff = {}
      if (p.price !== undefined && p.price !== null && p.price !== '') {
        const price = num(p.price)
        if (!Number.isFinite(price) || price < 0 || price > MAX_PRICE) return { error: `Enter a valid price for “${o.title || o.value}”.` }
        if (price !== (o.price || 0)) diff.price = Math.round(price * 100) / 100
      }
      if (p.title !== undefined) {
        const t = clean(p.title, 60)
        if (t && t !== (o.title || o.value)) diff.title = t
      }
      if (p.desc !== undefined) {
        const d = clean(p.desc, 200)
        if (d !== (o.desc || '')) diff.desc = d
      }
      if (p.hidden === true) diff.hidden = true
      if (Object.keys(diff).length) ((out.options ||= {})[step.id] ||= {})[o.value] = diff
    }

    const added = input.custom?.[step.id]
    if (Array.isArray(added) && added.length) {
      if (!canAddTo(step)) return { error: `New options can't be added to “${step.label}”.` }
      if (added.length > 20) return { error: 'That is too many new options for one section.' }
      const taken = new Set(allOptionsOf(step).map((o) => o.value))
      const list = []
      for (const c of added) {
        const value = clean(c?.value, 60)
        if (!value) return { error: `Give every new option in “${step.label}” a name.` }
        if (taken.has(value)) return { error: `“${value}” already exists in “${step.label}”.` }
        taken.add(value)
        const price = c.price === '' || c.price == null ? 0 : num(c.price)
        if (!Number.isFinite(price) || price < 0 || price > MAX_PRICE) return { error: `Enter a valid price for “${value}”.` }
        list.push({ value, ...(clean(c.title, 60) ? { title: clean(c.title, 60) } : {}), ...(clean(c.desc, 200) ? { desc: clean(c.desc, 200) } : {}), price: Math.round(price * 100) / 100 })
      }
      if (list.length) (out.custom ||= {})[step.id] = list
    }
  }

  // Customers must always be able to complete the builder: keep each section's default
  // and at least one choice visible, in every style.
  const effective = applyOverrides(base, out)
  for (const step of effective.steps) {
    const lists = [step.options, ...Object.values(step.optionsByStyle || {})].filter(Boolean)
    const origLists = [base.steps.find((s) => s.id === step.id).options, ...Object.values(base.steps.find((s) => s.id === step.id).optionsByStyle || {})].filter(Boolean)
    lists.forEach((list, i) => {
      if (step.required && list.length === 0 && origLists[i]?.length) out.__error = `“${step.label}” needs at least one visible option.`
      if (step.default && origLists[i]?.some((o) => o.value === step.default) && !list.some((o) => o.value === step.default)) {
        out.__error = `“${step.default}” is the default for “${step.label}”, so it can't be hidden.`
      }
    })
  }
  if (out.__error) return { error: out.__error }
  return { overrides: out }
}
