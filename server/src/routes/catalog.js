import { Router } from 'express'
import { requireSupabase } from '../lib/supabase.js'
import { dbToApi } from '../lib/productMapper.js'

const router = Router()

router.get('/', async (req, res) => {
  const db = requireSupabase(res)
  if (!db) return
  const { discipline, family } = req.query
  let query = db.from('products').select('*').eq('hidden', false).order('created_at', { ascending: true })
  if (discipline) query = query.eq('discipline', discipline)
  if (family) query = query.eq('family', family)
  const { data, error } = await query
  if (error) return res.status(500).json({ error: error.message })
  const products = data.map(dbToApi)
  res.json({ products, count: products.length })
})

router.get('/:sku', async (req, res) => {
  const db = requireSupabase(res)
  if (!db) return
  const sku = req.params.sku.replace(/-/g, ' ').toUpperCase()
  const { data, error } = await db.from('products').select('*').ilike('sku', sku).maybeSingle()
  if (error) return res.status(500).json({ error: error.message })
  if (!data) return res.status(404).json({ error: 'Product not found' })
  res.json({ product: dbToApi(data) })
})

export default router
