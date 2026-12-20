import { Router } from 'express'
import { requireSupabase } from '../lib/supabase.js'
import { isMissingTable, MIGRATION_HINT } from '../lib/db.js'
import { mapPost, mapReview, parseReview } from '../lib/content.js'
import { rateLimit } from '../lib/rateLimit.js'

const router = Router()

// Until migration 004 runs these return empty results so the storefront
// quietly falls back to its built-in content instead of erroring.

router.get('/blog', async (req, res) => {
  const db = requireSupabase(res)
  if (!db) return
  const { data, error } = await db
    .from('blog_posts')
    .select('*')
    .eq('published', true)
    .order('published_at', { ascending: false })
  if (isMissingTable(error)) return res.json({ posts: [], total: 0 })
  if (error) return res.status(500).json({ error: error.message })
  // total = every row (published or not): once any post exists in the database it replaces the built-in ones
  const { count } = await db.from('blog_posts').select('id', { count: 'exact', head: true })
  res.set('Cache-Control', 'public, max-age=0, s-maxage=20, stale-while-revalidate=60')
  res.json({ posts: data.map(mapPost), total: count || 0 })
})

router.get('/blog/:slug', async (req, res) => {
  const db = requireSupabase(res)
  if (!db) return
  const { data, error } = await db.from('blog_posts').select('*').eq('slug', req.params.slug).eq('published', true).maybeSingle()
  if (isMissingTable(error) || (!error && !data)) return res.status(404).json({ error: 'Not found' })
  if (error) return res.status(500).json({ error: error.message })
  res.json({ post: mapPost(data) })
})

router.get('/reviews', async (req, res) => {
  const db = requireSupabase(res)
  if (!db) return
  const { data, error } = await db
    .from('reviews')
    .select('*')
    .eq('status', 'approved')
    .order('created_at', { ascending: false })
    .limit(200)
  if (isMissingTable(error)) return res.json({ reviews: [] })
  if (error) return res.status(500).json({ error: error.message })
  res.set('Cache-Control', 'public, max-age=0, s-maxage=20, stale-while-revalidate=60')
  res.json({ reviews: data.map(mapReview) })
})

// Customer-submitted testimonial: lands as "pending" until approved in admin.
router.post('/reviews', rateLimit({ windowMs: 60 * 60 * 1000, max: 8 }), async (req, res) => {
  const db = requireSupabase(res)
  if (!db) return
  if (req.body?.company) return res.status(201).json({ ok: true }) // honeypot: bots fill hidden fields
  const parsed = parseReview({ ...req.body, source: 'website', sourceUrl: '' })
  if (parsed.error) return res.status(400).json({ error: parsed.error })
  const { error } = await db.from('reviews').insert({ ...parsed.value, status: 'pending' })
  if (isMissingTable(error)) return res.status(503).json({ error: MIGRATION_HINT })
  if (error) return res.status(400).json({ error: error.message })
  res.status(201).json({ ok: true })
})

router.get('/settings', async (req, res) => {
  const db = requireSupabase(res)
  if (!db) return
  const { data, error } = await db.from('site_settings').select('key, value')
  if (isMissingTable(error)) return res.json({ topPickSku: null })
  if (error) return res.status(500).json({ error: error.message })
  const map = Object.fromEntries(data.map((r) => [r.key, r.value]))
  res.set('Cache-Control', 'public, max-age=0, s-maxage=20, stale-while-revalidate=60')
  res.json({ topPickSku: typeof map.top_pick_sku === 'string' ? map.top_pick_sku : null })
})

export default router
