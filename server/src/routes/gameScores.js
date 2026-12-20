import { Router } from 'express'
import { requireSupabase } from '../lib/supabase.js'

const router = Router()

function monthStartUtc() {
  const d = new Date()
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1)).toISOString()
}

router.get('/', async (req, res) => {
  const db = requireSupabase(res)
  if (!db) return
  const { data, error } = await db
    .from('game_scores')
    .select('name, score')
    .gte('created_at', monthStartUtc())
    .order('score', { ascending: false })
    .limit(5)
  if (error) return res.status(500).json({ error: error.message })
  res.json({ scores: data })
})

router.post('/', async (req, res) => {
  const name = String(req.body?.name ?? '').trim().slice(0, 20)
  const score = Math.floor(Number(req.body?.score))
  if (!name) return res.status(400).json({ error: 'A name is required' })
  if (!Number.isFinite(score) || score < 1 || score > 99999) {
    return res.status(400).json({ error: 'Invalid score' })
  }
  const db = requireSupabase(res)
  if (!db) return
  const { error } = await db.from('game_scores').insert({ name, score })
  if (error) return res.status(500).json({ error: error.message })
  res.status(201).json({ saved: true })
})

export default router
