import { Router } from 'express'
import { requireSupabase } from '../lib/supabase.js'
import { requireAdmin } from '../lib/adminAuth.js'
import { dbToApi, apiToDb } from '../lib/productMapper.js'

const router = Router()
router.use(requireAdmin)

router.get('/', async (req, res) => {
  const db = requireSupabase(res)
  if (!db) return
  const { data, error } = await db.from('products').select('*').order('created_at', { ascending: false })
  if (error) return res.status(500).json({ error: error.message })
  res.json({ products: data.map(dbToApi) })
})

router.get('/:sku', async (req, res) => {
  const db = requireSupabase(res)
  if (!db) return
  const { data, error } = await db.from('products').select('*').eq('sku', req.params.sku).maybeSingle()
  if (error) return res.status(500).json({ error: error.message })
  if (!data) return res.status(404).json({ error: 'Product not found' })
  res.json({ product: dbToApi(data) })
})

router.post('/', async (req, res) => {
  const db = requireSupabase(res)
  if (!db) return
  const { sku, name, type, price, stockStatus } = req.body || {}
  if (!sku || !name || !type || !price || !stockStatus) {
    return res.status(400).json({ error: 'sku, name, type, price, and stockStatus are required' })
  }
  const { data, error } = await db.from('products').insert(apiToDb(req.body)).select().single()
  if (error) return res.status(400).json({ error: error.message })
  res.status(201).json({ product: dbToApi(data) })
})

router.put('/:sku', async (req, res) => {
  const db = requireSupabase(res)
  if (!db) return
  const row = apiToDb({ ...req.body, sku: req.params.sku })
  delete row.sku // sku is the primary key/route param, not updatable via body
  row.updated_at = new Date().toISOString()
  const { data, error } = await db.from('products').update(row).eq('sku', req.params.sku).select().maybeSingle()
  if (error) return res.status(400).json({ error: error.message })
  if (!data) return res.status(404).json({ error: 'Product not found' })
  res.json({ product: dbToApi(data) })
})

// Apply the same small set of fields to many products at once — e.g. mark a
// batch out-of-stock, hide a batch from the store, or set a discount ribbon
// across a whole discipline. Deliberately limited to these fields rather
// than arbitrary bulk field-editing, which risks silently overwriting
// per-product data (gallery, variants, etc.) that wasn't meant to change.
const BULK_FIELDS = ['stockStatus', 'hidden', 'discountRibbon', 'popular']

router.post('/bulk', async (req, res) => {
  const db = requireSupabase(res)
  if (!db) return
  const { skus, fields } = req.body || {}
  if (!Array.isArray(skus) || skus.length === 0) {
    return res.status(400).json({ error: 'skus must be a non-empty array' })
  }
  const patch = {}
  for (const key of BULK_FIELDS) if (key in (fields || {})) patch[key] = fields[key]
  if (Object.keys(patch).length === 0) {
    return res.status(400).json({ error: `fields must include at least one of: ${BULK_FIELDS.join(', ')}` })
  }
  // apiToDb expects a full product shape, so map just the touched columns directly.
  const columnMap = { stockStatus: 'stock_status', hidden: 'hidden', discountRibbon: 'discount_ribbon', popular: 'popular' }
  const update = { updated_at: new Date().toISOString() }
  for (const key of Object.keys(patch)) update[columnMap[key]] = patch[key]

  const { data, error } = await db.from('products').update(update).in('sku', skus).select()
  if (error) return res.status(400).json({ error: error.message })
  res.json({ updated: data.length, products: data.map(dbToApi) })
})

router.delete('/:sku', async (req, res) => {
  const db = requireSupabase(res)
  if (!db) return
  const { error } = await db.from('products').delete().eq('sku', req.params.sku)
  if (error) return res.status(400).json({ error: error.message })
  res.status(204).end()
})

export default router
