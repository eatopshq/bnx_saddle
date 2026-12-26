import { Router } from 'express'
import { requireSupabase } from '../lib/supabase.js'
import { isMissingTable, MIGRATION_HINT } from '../lib/db.js'
import { verifyTrackToken } from '../lib/track.js'
import { stageLabel, STAGES } from '../lib/stages.js'
import { rateLimit } from '../lib/rateLimit.js'
import { sendCustomerMessageAlert, sendOrderLinksEmail } from '../lib/mailer.js'

const router = Router()
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const MAX_MESSAGES_PER_ORDER = 300

// Same response for "no such order" and "wrong token" so ids can't be probed.
const notFound = (res) => res.status(404).json({ error: 'We could not find that order. Please use the link from your email.' })

async function loadOrder(db, id, token) {
  if (!UUID.test(id) || !verifyTrackToken(id, token)) return null
  const { data } = await db.from('orders').select('*').eq('id', id).maybeSingle()
  return data || null
}

// "Find my orders": emails the customer their order links. The reply is always the same,
// so this can't be used to discover which emails have orders.
router.post('/lookup', rateLimit({ windowMs: 60 * 60 * 1000, max: 6 }), async (req, res) => {
  const db = requireSupabase(res)
  if (!db) return
  const email = typeof req.body?.email === 'string' ? req.body.email.trim() : ''
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) {
    return res.status(400).json({ error: 'Please enter a valid email address.' })
  }
  const { data: orders } = await db
    .from('orders')
    .select('id, status, order_number')
    .ilike('customer_email', email)
    .order('created_at', { ascending: false })
    .limit(10)
  if (orders?.length) {
    try {
      await sendOrderLinksEmail({
        to: email,
        orders: orders.map((o) => ({ id: o.id, ref: o.order_number || o.id.slice(0, 8).toUpperCase(), label: stageLabel(o.status) })),
      })
    } catch (err) {
      console.error('[track] could not email order links:', err.message)
    }
  }
  res.json({ ok: true })
})

router.get('/:id', rateLimit({ windowMs: 60 * 1000, max: 60 }), async (req, res) => {
  const db = requireSupabase(res)
  if (!db) return
  const order = await loadOrder(db, req.params.id, req.query.t)
  if (!order) return notFound(res)

  const { data: events } = await db
    .from('order_stage_events')
    .select('stage, note, photo_url, created_at')
    .eq('order_id', order.id)
    .order('created_at', { ascending: true })

  const { data: messages, error: msgError } = await db
    .from('order_messages')
    .select('id, sender, body, created_at')
    .eq('order_id', order.id)
    .order('created_at', { ascending: true })

  res.set('Cache-Control', 'no-store')
  res.json({
    order: {
      ref: order.order_number || order.id.slice(0, 8).toUpperCase(),
      customerName: order.customer_name,
      status: order.status,
      statusLabel: stageLabel(order.status),
      placedAt: order.created_at,
      expectedShipDate: order.expected_ship_date,
      amount: order.quoted_price,
      trackingId: order.tracking_id,
      carrier: order.carrier,
    },
    stages: STAGES.map((s) => ({ key: s.key, label: s.label })),
    events: (events || []).map((e) => ({ stage: e.stage, label: stageLabel(e.stage), note: e.note, photoUrl: e.photo_url, at: e.created_at })),
    messages: isMissingTable(msgError) ? [] : messages || [],
    messagingAvailable: !isMissingTable(msgError),
  })
})

router.post('/:id/messages', rateLimit({ windowMs: 10 * 60 * 1000, max: 12 }), async (req, res) => {
  const db = requireSupabase(res)
  if (!db) return
  const order = await loadOrder(db, req.params.id, req.body?.t)
  if (!order) return notFound(res)
  const body = typeof req.body?.body === 'string' ? req.body.body.trim() : ''
  if (!body) return res.status(400).json({ error: 'Please write a message.' })
  if (body.length > 2000) return res.status(400).json({ error: 'Messages are limited to 2000 characters.' })

  const { count, error: countError } = await db.from('order_messages').select('id', { count: 'exact', head: true }).eq('order_id', order.id)
  if (isMissingTable(countError)) return res.status(503).json({ error: MIGRATION_HINT })
  if ((count || 0) >= MAX_MESSAGES_PER_ORDER) return res.status(429).json({ error: 'This conversation is full — please email us instead.' })

  const { data, error } = await db.from('order_messages').insert({ order_id: order.id, sender: 'customer', body }).select('id, sender, body, created_at').single()
  if (error) return res.status(400).json({ error: error.message })

  sendCustomerMessageAlert({ customerName: order.customer_name, orderId: order.id, orderNumber: order.order_number, body }).catch(() => {})
  res.status(201).json({ message: data })
})

export default router
