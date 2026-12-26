import { Router } from 'express'
import { requireAdmin } from '../lib/adminAuth.js'
import { builderConfig as BASE } from '../data/builderConfig.js'
import { MIGRATION_HINT, isMissingTable } from '../lib/db.js'
import { allOptionsOf, canAddTo, isEditableStep, readOverridesForAdmin, sanitizeOverrides, saveOverrides } from '../lib/builderStore.js'

const router = Router()
router.use(requireAdmin)

// What the pricing screen edits: the baseline (so it can show "was $X") plus saved overrides.
const baselineView = () => ({
  currency: BASE.currency,
  leadTime: BASE.leadTime,
  groups: BASE.groups,
  styles: BASE.styles.map((s) => ({ id: s.id, name: s.name, basePrice: s.basePrice })),
  steps: BASE.steps
    .filter(isEditableStep)
    .map((s) => ({
      id: s.id,
      group: s.group,
      label: s.label,
      input: s.input,
      canAdd: canAddTo(s),
      default: s.default ?? null,
      options: allOptionsOf(s).map((o) => ({ value: o.value, title: o.title || o.value, desc: o.desc || '', price: o.price || 0, standard: !!o.standard })),
    })),
})

router.get('/', async (req, res) => {
  const { overrides, needsMigration } = await readOverridesForAdmin()
  res.json({ base: baselineView(), overrides, needsMigration })
})

router.put('/', async (req, res) => {
  const parsed = sanitizeOverrides(BASE, req.body?.overrides ?? req.body)
  if (parsed.error) return res.status(400).json({ error: parsed.error })
  const { error } = await saveOverrides(parsed.overrides)
  if (error) return res.status(isMissingTable(error) ? 503 : 500).json({ error: isMissingTable(error) ? MIGRATION_HINT : error.message })
  res.json({ ok: true, overrides: parsed.overrides })
})

router.delete('/', async (req, res) => {
  const { error } = await saveOverrides({})
  if (error) return res.status(500).json({ error: error.message })
  res.json({ ok: true, overrides: {} })
})

export default router
