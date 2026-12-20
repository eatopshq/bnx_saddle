import { Router } from 'express'
import { requireSupabase } from '../lib/supabase.js'
import { requireAdmin } from '../lib/adminAuth.js'

const router = Router()
router.use(requireAdmin)

router.get('/', async (req, res) => {
  const db = requireSupabase(res)
  if (!db) return
  const { data, error } = await db
    .from('newsletter_subscribers')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) return res.status(500).json({ error: error.message })
  res.json({ subscribers: data })
})

// Plain-text CSV, easy to import into Mailchimp/Klaviyo/etc. for real campaigns.
router.get('/export.csv', async (req, res) => {
  const db = requireSupabase(res)
  if (!db) return
  const { data, error } = await db
    .from('newsletter_subscribers')
    .select('email, created_at')
    .order('created_at', { ascending: false })
  if (error) return res.status(500).json({ error: error.message })
  // A leading = + - @ would be run as a formula by spreadsheet apps, so defuse it.
  const safe = (v) => (/^[=+\-@]/.test(v) ? `'${v}` : v)
  const rows = ['email,subscribed_at', ...data.map((s) => `${safe(s.email)},${s.created_at}`)]
  res.setHeader('Content-Type', 'text/csv')
  res.setHeader('Content-Disposition', 'attachment; filename="newsletter-subscribers.csv"')
  res.send(rows.join('\n'))
})

// Bulk-add contacts, e.g. a CSV exported from the old Wix site. Only valid
// email addresses are kept; addresses already subscribed are skipped.
router.post('/import', async (req, res) => {
  const db = requireSupabase(res)
  if (!db) return
  const raw = Array.isArray(req.body?.emails) ? req.body.emails : []
  const seen = new Set()
  const emails = []
  for (const value of raw) {
    const email = String(value || '').trim().toLowerCase()
    if (email.length <= 200 && /^[^\s@,;"']+@[^\s@,;"']+\.[^\s@,;"']+$/.test(email) && !seen.has(email)) {
      seen.add(email)
      emails.push(email)
    }
  }
  if (!emails.length) return res.status(400).json({ error: 'No valid email addresses found.' })
  if (emails.length > 20000) return res.status(400).json({ error: 'Please import at most 20,000 addresses at a time.' })

  let added = 0
  for (let i = 0; i < emails.length; i += 500) {
    const chunk = emails.slice(i, i + 500).map((email) => ({ email }))
    const { data, error } = await db.from('newsletter_subscribers').upsert(chunk, { onConflict: 'email', ignoreDuplicates: true }).select('email')
    if (error) return res.status(500).json({ error: error.message, added })
    added += data.length
  }
  res.json({ valid: emails.length, added, alreadySubscribed: emails.length - added, invalid: raw.length - emails.length })
})

export default router
