import { Router } from 'express'
import { requireSupabase } from '../lib/supabase.js'

const router = Router()

router.post('/', async (req, res) => {
  const { email } = req.body || {}
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'A valid email is required' })
  }
  const db = requireSupabase(res)
  if (!db) return
  // Upsert on the unique email column so re-submitting the same address
  // (e.g. clicking "Join" twice) doesn't error.
  const { error } = await db
    .from('newsletter_subscribers')
    .upsert({ email: email.toLowerCase() }, { onConflict: 'email', ignoreDuplicates: true })
  if (error) return res.status(400).json({ error: error.message })
  res.status(201).json({ email, subscribed: true })
})

export default router
