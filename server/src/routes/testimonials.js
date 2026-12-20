import { Router } from 'express'
import { requireSupabase } from '../lib/supabase.js'
import { isMissingTable, MIGRATION_HINT } from '../lib/db.js'
import { parseReview } from '../lib/content.js'
import { rateLimit } from '../lib/rateLimit.js'

const router = Router()

// "Share your testimonial" form. Saved as a pending review for approval in
// admin (it used to live in server memory, which serverless discards).
router.post('/', rateLimit({ windowMs: 60 * 60 * 1000, max: 8 }), async (req, res) => {
  const db = requireSupabase(res)
  if (!db) return
  if (req.body?.company) return res.status(201).json({ ok: true })
  const parsed = parseReview({ ...req.body, source: 'website', sourceUrl: '' })
  if (parsed.error) return res.status(400).json({ error: parsed.error })
  const { error } = await db.from('reviews').insert({ ...parsed.value, status: 'pending' })
  if (isMissingTable(error)) return res.status(503).json({ error: MIGRATION_HINT })
  if (error) return res.status(400).json({ error: error.message })
  res.status(201).json({ ok: true })
})

export default router
