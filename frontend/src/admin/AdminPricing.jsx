import { useEffect, useMemo, useState } from 'react'
import { getBuilderPricing, saveBuilderPricing, resetBuilderPricing } from '../lib/adminApi.js'
import { useConfirm } from './ConfirmDialog.jsx'
import './admin.css'

// Turns the baseline + saved overrides into one flat, fully-populated draft to edit.
function makeDraft(base, ov = {}) {
  const styles = {}
  for (const s of base.styles) styles[s.id] = String(ov.styles?.[s.id]?.basePrice ?? s.basePrice)
  const options = {}
  for (const step of base.steps) {
    options[step.id] = {}
    for (const o of step.options) {
      const p = ov.options?.[step.id]?.[o.value] || {}
      options[step.id][o.value] = {
        price: String(p.price ?? o.price),
        title: p.title ?? o.title,
        desc: p.desc ?? o.desc,
        hidden: !!p.hidden,
      }
    }
  }
  const custom = {}
  for (const [stepId, list] of Object.entries(ov.custom || {})) custom[stepId] = list.map((c) => ({ value: c.value, title: c.title || '', desc: c.desc || '', price: String(c.price ?? 0), saved: true }))
  return { leadTime: ov.leadTime ?? base.leadTime, styles, options, custom }
}

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)

export default function AdminPricing() {
  const [confirm, confirmDialog] = useConfirm()
  const [data, setData] = useState(null)
  const [draft, setDraft] = useState(null)
  const [saved, setSaved] = useState(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [open, setOpen] = useState({})

  const load = async () => {
    try {
      const res = await getBuilderPricing()
      const d = makeDraft(res.base, res.overrides)
      setData(res)
      setDraft(d)
      setSaved(d)
      setError('')
    } catch (e) {
      setError(e.message)
    }
  }
  useEffect(() => {
    load()
  }, [])

  const dirty = useMemo(() => !!draft && !same(draft, saved), [draft, saved])

  useEffect(() => {
    if (!dirty) return
    const warn = (e) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  if (!data || !draft) {
    return (
      <div>
        <div className="bnx-admin__title-row"><h1>Builder pricing</h1></div>
        {error ? <div className="bnx-admin__error">{error}</div> : <p className="bnx-admin-hint">Loading…</p>}
      </div>
    )
  }

  const { base } = data
  const setOpt = (stepId, value, patch) =>
    setDraft((d) => ({ ...d, options: { ...d.options, [stepId]: { ...d.options[stepId], [value]: { ...d.options[stepId][value], ...patch } } } }))
  const setCustom = (stepId, i, patch) =>
    setDraft((d) => ({ ...d, custom: { ...d.custom, [stepId]: d.custom[stepId].map((c, idx) => (idx === i ? { ...c, ...patch } : c)) } }))
  const addCustom = (stepId) => setDraft((d) => ({ ...d, custom: { ...d.custom, [stepId]: [...(d.custom[stepId] || []), { value: '', title: '', desc: '', price: '0' }] } }))
  const removeCustom = (stepId, i) => setDraft((d) => ({ ...d, custom: { ...d.custom, [stepId]: d.custom[stepId].filter((_, idx) => idx !== i) } }))

  const styleChanged = (s) => Number(draft.styles[s.id]) !== s.basePrice
  const optionChanged = (stepId, o) => {
    const d = draft.options[stepId][o.value]
    return Number(d.price) !== o.price || d.title !== o.title || d.desc !== o.desc || d.hidden
  }
  const changeCount =
    base.styles.filter(styleChanged).length +
    base.steps.reduce((n, s) => n + s.options.filter((o) => optionChanged(s.id, o)).length + (draft.custom[s.id]?.length || 0), 0) +
    (draft.leadTime !== base.leadTime ? 1 : 0)

  async function save() {
    setError('')
    setNotice('')
    const payload = {
      leadTime: draft.leadTime,
      styles: Object.fromEntries(Object.entries(draft.styles).map(([id, p]) => [id, { basePrice: p }])),
      options: draft.options,
      custom: Object.fromEntries(Object.entries(draft.custom).map(([id, list]) => [id, list.map(({ value, title, desc, price }) => ({ value, title, desc, price }))])),
    }
    const ok = await confirm({
      title: 'Save pricing changes?',
      message: 'New prices apply to everyone using the builder straight away. Orders already placed keep their price.',
      confirmLabel: 'Save changes',
    })
    if (!ok) return
    setBusy(true)
    try {
      await saveBuilderPricing(payload)
      await load()
      setNotice('Saved. The builder is using these prices now.')
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  async function resetAll() {
    const ok = await confirm({
      title: 'Reset all pricing?',
      message: 'Every price, name, description and hidden option goes back to the original built-in values, and custom options you added are removed.',
      confirmLabel: 'Reset everything',
      danger: true,
    })
    if (!ok) return
    setBusy(true)
    try {
      await resetBuilderPricing()
      await load()
      setNotice('Reset to the original pricing.')
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  const groups = base.groups.map((g) => ({ ...g, steps: base.steps.filter((s) => s.group === g.id) })).filter((g) => g.steps.length)

  return (
    <div className="bnx-pricing">
      {confirmDialog}
      <div className="bnx-admin__title-row">
        <h1>Builder pricing</h1>
        <button type="button" className="bnx-admin-btn bnx-admin-btn--secondary" onClick={resetAll} disabled={busy}>
          Reset to defaults
        </button>
      </div>
      <p className="bnx-admin-hint" style={{ marginTop: -8, marginBottom: 20, maxWidth: 680 }}>
        Set the base price for each saddle style and the add-on price for every option in the &ldquo;Build your custom saddle&rdquo; steps. Prices are in USD;
        leave an add-on at 0 to make it included. Hiding an option removes it from the builder.
      </p>

      {data.needsMigration && <div className="bnx-admin__error">Saving needs database migration 004 (site_settings table) to be run first.</div>}
      {error && <div className="bnx-admin__error" style={{ marginBottom: 16 }}>{error}</div>}
      {notice && <div className="bnx-pricing__notice">{notice}</div>}

      <section className="bnx-pricing__card">
        <h3>Saddle styles — base price</h3>
        <div className="bnx-pricing__grid">
          {base.styles.map((s) => (
            <label key={s.id} className={styleChanged(s) ? 'is-changed' : ''}>
              <span>{s.name}</span>
              <div className="bnx-pricing__money">
                <b>$</b>
                <input type="number" min="0" step="1" inputMode="decimal" value={draft.styles[s.id]} onChange={(e) => setDraft((d) => ({ ...d, styles: { ...d.styles, [s.id]: e.target.value } }))} />
              </div>
              {styleChanged(s) && <em>was ${s.basePrice}</em>}
            </label>
          ))}
          <label className={draft.leadTime !== base.leadTime ? 'is-changed' : ''}>
            <span>Lead time shown to customers</span>
            <input value={draft.leadTime} maxLength={40} onChange={(e) => setDraft((d) => ({ ...d, leadTime: e.target.value }))} />
          </label>
        </div>
      </section>

      {groups.map((g) => (
        <section key={g.id} className="bnx-pricing__group">
          <h2>{g.label || g.title || g.id}</h2>
          {g.steps.map((step) => {
            const isOpen = !!open[step.id]
            const mods = step.options.filter((o) => optionChanged(step.id, o)).length + (draft.custom[step.id]?.length || 0)
            return (
              <div key={step.id} className="bnx-pricing__step">
                <button type="button" className="bnx-pricing__stephead" aria-expanded={isOpen} onClick={() => setOpen((o) => ({ ...o, [step.id]: !o[step.id] }))}>
                  <span>{step.label}</span>
                  <small>{step.options.length} options{mods ? ` · ${mods} changed` : ''}</small>
                  <i aria-hidden="true">{isOpen ? '−' : '+'}</i>
                </button>
                {isOpen && (
                  <div className="bnx-pricing__options">
                    {step.options.map((o) => {
                      const d = draft.options[step.id][o.value]
                      const isDefault = step.default === o.value
                      return (
                        <div key={o.value} className={`bnx-pricing__opt ${d.hidden ? 'is-hidden' : ''} ${optionChanged(step.id, o) ? 'is-changed' : ''}`}>
                          <div className="bnx-pricing__optmain">
                            <input aria-label="Option name" value={d.title} maxLength={60} onChange={(e) => setOpt(step.id, o.value, { title: e.target.value })} />
                            <input aria-label="Description" value={d.desc} maxLength={200} placeholder="Description (optional)" onChange={(e) => setOpt(step.id, o.value, { desc: e.target.value })} />
                          </div>
                          <div className="bnx-pricing__optside">
                            <div className="bnx-pricing__money">
                              <b>+$</b>
                              <input aria-label="Add-on price" type="number" min="0" step="1" inputMode="decimal" value={d.price} onChange={(e) => setOpt(step.id, o.value, { price: e.target.value })} />
                            </div>
                            <label className="bnx-pricing__hide" title={isDefault ? 'The default option cannot be hidden' : ''}>
                              <input type="checkbox" checked={d.hidden} disabled={isDefault} onChange={(e) => setOpt(step.id, o.value, { hidden: e.target.checked })} />
                              <span>Hide</span>
                            </label>
                          </div>
                          {optionChanged(step.id, o) && (
                            <button type="button" className="bnx-pricing__undo" onClick={() => setOpt(step.id, o.value, { price: String(o.price), title: o.title, desc: o.desc, hidden: false })}>
                              Undo (was +${o.price})
                            </button>
                          )}
                        </div>
                      )
                    })}
                    {(draft.custom[step.id] || []).map((c, i) => (
                      <div key={i} className="bnx-pricing__opt is-changed is-custom">
                        <div className="bnx-pricing__optmain">
                          <input aria-label="New option name" value={c.value} maxLength={60} placeholder="New option name" onChange={(e) => setCustom(step.id, i, { value: e.target.value, title: e.target.value })} />
                          <input aria-label="Description" value={c.desc} maxLength={200} placeholder="Description (optional)" onChange={(e) => setCustom(step.id, i, { desc: e.target.value })} />
                        </div>
                        <div className="bnx-pricing__optside">
                          <div className="bnx-pricing__money">
                            <b>+$</b>
                            <input aria-label="Add-on price" type="number" min="0" step="1" inputMode="decimal" value={c.price} onChange={(e) => setCustom(step.id, i, { price: e.target.value })} />
                          </div>
                          <button type="button" className="bnx-admin-repeat__delete" onClick={() => removeCustom(step.id, i)} aria-label="Remove new option" title="Remove">×</button>
                        </div>
                      </div>
                    ))}
                    {step.canAdd && (
                      <button type="button" className="bnx-invoice__add" onClick={() => addCustom(step.id)}>
                        + Add an option
                      </button>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </section>
      ))}

      <div className={`bnx-pricing__bar ${dirty ? 'is-visible' : ''}`} role="region" aria-label="Unsaved changes">
        <span>{dirty ? 'You have unsaved changes.' : `${changeCount} custom setting${changeCount === 1 ? '' : 's'} in use`}</span>
        <button type="button" className="bnx-admin-btn bnx-admin-btn--secondary" onClick={() => setDraft(saved)} disabled={!dirty || busy}>
          Discard
        </button>
        <button type="button" className="bnx-admin-btn" onClick={save} disabled={!dirty || busy}>
          {busy ? 'Saving…' : 'Save changes'}
        </button>
      </div>
    </div>
  )
}
