import { Router } from 'express'
import { requireSupabase } from '../lib/supabase.js'
import { requireAdmin } from '../lib/adminAuth.js'
import { isMissingTable, MIGRATION_HINT } from '../lib/db.js'
import { parsePost, parseReview } from '../lib/content.js'

const router = Router()
router.use(requireAdmin)

const fail = (res, error) =>
  isMissingTable(error)
    ? res.status(503).json({ error: MIGRATION_HINT })
    : res.status(error.code === '23505' ? 409 : 400).json({ error: error.code === '23505' ? 'That slug is already used.' : error.message })

// ── Blog ────────────────────────────────────────────────────────────────
router.get('/blog', async (req, res) => {
  const db = requireSupabase(res)
  if (!db) return
  const { data, error } = await db.from('blog_posts').select('*').order('created_at', { ascending: false })
  if (isMissingTable(error)) return res.json({ posts: [], needsMigration: true })
  if (error) return res.status(500).json({ error: error.message })
  res.json({ posts: data })
})

router.post('/blog', async (req, res) => {
  const db = requireSupabase(res)
  if (!db) return
  const parsed = parsePost(req.body)
  if (parsed.error) return res.status(400).json({ error: parsed.error })
  const row = { ...parsed.value, published_at: parsed.value.published ? new Date().toISOString() : null }
  const { data, error } = await db.from('blog_posts').insert(row).select().single()
  if (error) return fail(res, error)
  res.status(201).json({ post: data })
})

router.put('/blog/:id', async (req, res) => {
  const db = requireSupabase(res)
  if (!db) return
  const parsed = parsePost(req.body)
  if (parsed.error) return res.status(400).json({ error: parsed.error })
  const { data: existing, error: findError } = await db.from('blog_posts').select('published_at').eq('id', req.params.id).maybeSingle()
  if (findError) return fail(res, findError)
  if (!existing) return res.status(404).json({ error: 'Post not found' })
  const row = {
    ...parsed.value,
    published_at: parsed.value.published ? existing.published_at || new Date().toISOString() : existing.published_at,
    updated_at: new Date().toISOString(),
  }
  const { data, error } = await db.from('blog_posts').update(row).eq('id', req.params.id).select().single()
  if (error) return fail(res, error)
  res.json({ post: data })
})

router.delete('/blog/:id', async (req, res) => {
  const db = requireSupabase(res)
  if (!db) return
  const { error } = await db.from('blog_posts').delete().eq('id', req.params.id)
  if (error) return fail(res, error)
  res.json({ ok: true })
})

// Copies the built-in posts (blog.json) into the database so they become editable.
// Existing slugs are left untouched, so running it twice is harmless.
router.post('/blog/import', async (req, res) => {
  const db = requireSupabase(res)
  if (!db) return
  const incoming = Array.isArray(req.body?.posts) ? req.body.posts.slice(0, 100) : []
  const rows = []
  for (const p of incoming) {
    const parsed = parsePost({ ...p, published: true })
    if (parsed.error) continue
    const date = typeof p.date === 'string' && !Number.isNaN(Date.parse(p.date)) ? new Date(p.date).toISOString() : new Date().toISOString()
    rows.push({ ...parsed.value, published_at: date })
  }
  if (!rows.length) return res.status(400).json({ error: 'No valid posts to import.' })
  const { data, error } = await db.from('blog_posts').upsert(rows, { onConflict: 'slug', ignoreDuplicates: true }).select('slug')
  if (error) return fail(res, error)
  res.json({ imported: data.length, skipped: rows.length - data.length })
})

// ── Reviews ─────────────────────────────────────────────────────────────
router.get('/reviews', async (req, res) => {
  const db = requireSupabase(res)
  if (!db) return
  let query = db.from('reviews').select('*').order('created_at', { ascending: false })
  if (req.query.status) query = query.eq('status', req.query.status)
  const { data, error } = await query
  if (isMissingTable(error)) return res.json({ reviews: [], needsMigration: true })
  if (error) return res.status(500).json({ error: error.message })
  res.json({ reviews: data })
})

// Add a review yourself (e.g. copied from Facebook) — published immediately.
router.post('/reviews', async (req, res) => {
  const db = requireSupabase(res)
  if (!db) return
  const parsed = parseReview(req.body)
  if (parsed.error) return res.status(400).json({ error: parsed.error })
  const { data, error } = await db.from('reviews').insert({ ...parsed.value, status: 'approved' }).select().single()
  if (error) return fail(res, error)
  res.status(201).json({ review: data })
})

router.patch('/reviews/:id', async (req, res) => {
  const db = requireSupabase(res)
  if (!db) return
  const patch = {}
  if (['pending', 'approved', 'rejected'].includes(req.body?.status)) patch.status = req.body.status
  if (!Object.keys(patch).length) return res.status(400).json({ error: 'Nothing to update.' })
  const { data, error } = await db.from('reviews').update(patch).eq('id', req.params.id).select().maybeSingle()
  if (error) return fail(res, error)
  if (!data) return res.status(404).json({ error: 'Review not found' })
  res.json({ review: data })
})

router.delete('/reviews/:id', async (req, res) => {
  const db = requireSupabase(res)
  if (!db) return
  const { error } = await db.from('reviews').delete().eq('id', req.params.id)
  if (error) return fail(res, error)
  res.json({ ok: true })
})

// ── Settings: homepage "top pick of the week" ───────────────────────────
router.get('/settings', async (req, res) => {
  const db = requireSupabase(res)
  if (!db) return
  const { data, error } = await db.from('site_settings').select('key, value')
  if (isMissingTable(error)) return res.json({ topPickSku: null, needsMigration: true })
  if (error) return res.status(500).json({ error: error.message })
  const map = Object.fromEntries(data.map((r) => [r.key, r.value]))
  res.json({ topPickSku: typeof map.top_pick_sku === 'string' ? map.top_pick_sku : null })
})

router.put('/settings/top-pick', async (req, res) => {
  const db = requireSupabase(res)
  if (!db) return
  const sku = typeof req.body?.sku === 'string' ? req.body.sku.trim() : ''
  if (sku) {
    const { data: product } = await db.from('products').select('sku, type, hidden').eq('sku', sku).maybeSingle()
    if (!product) return res.status(404).json({ error: 'No product with that SKU.' })
    if (product.type !== 'saddle') return res.status(400).json({ error: 'The top pick has to be a saddle.' })
    if (product.hidden) return res.status(400).json({ error: 'That saddle is hidden from the store — show it first.' })
  }
  const { error } = sku
    ? await db.from('site_settings').upsert({ key: 'top_pick_sku', value: sku, updated_at: new Date().toISOString() })
    : await db.from('site_settings').delete().eq('key', 'top_pick_sku')
  if (error) return fail(res, error)
  res.json({ topPickSku: sku || null })
})

export default router
