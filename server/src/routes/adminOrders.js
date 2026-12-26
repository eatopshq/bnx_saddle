import { Router } from 'express'
import { requireSupabase, supabase } from '../lib/supabase.js'
import { requireAdmin } from '../lib/adminAuth.js'
import { STAGE_KEYS, stageLabel } from '../lib/stages.js'
import { sendStageUpdateEmail, sendShippedEmail, sendOrderConfirmationEmail, sendOrderMessageEmail } from '../lib/mailer.js'
import { isMissingTable, MIGRATION_HINT } from '../lib/db.js'
import { generateBuildSheetPdf } from '../lib/pdf.js'
import { confirmationDefaults, cleanConfirmationOptions, renderConfirmation, formatDay, orderRefOf, PAYMENT_METHODS } from '../lib/confirmation.js'

const PHOTO_BUCKET = 'order-photos'

// `photo` arrives as a data: URL (e.g. "data:image/jpeg;base64,...") from a
// plain <input type="file"> read client-side with FileReader — no multipart
// parser needed. Returns the public URL, or null if no photo was sent.
async function uploadStagePhoto(orderId, photoDataUrl) {
  if (!photoDataUrl) return null
  const match = /^data:(image\/[a-zA-Z+]+);base64,(.+)$/.exec(photoDataUrl)
  if (!match) throw new Error('Photo must be a base64 image data URL')
  const [, mimeType, base64] = match
  const ext = mimeType.split('/')[1].replace('jpeg', 'jpg')
  const path = `${orderId}/${Date.now()}.${ext}`
  const buffer = Buffer.from(base64, 'base64')
  const { error } = await supabase.storage.from(PHOTO_BUCKET).upload(path, buffer, { contentType: mimeType })
  if (error) throw new Error(`Photo upload failed: ${error.message}`)
  const { data } = supabase.storage.from(PHOTO_BUCKET).getPublicUrl(path)
  return data.publicUrl
}

const router = Router()
router.use(requireAdmin)

router.get('/', async (req, res) => {
  const db = requireSupabase(res)
  if (!db) return
  const { status } = req.query
  let query = db.from('orders').select('*').order('created_at', { ascending: false })
  if (status) query = query.eq('status', status)
  const { data, error } = await query
  if (error) return res.status(500).json({ error: error.message })
  res.json({ orders: data })
})

router.get('/:id', async (req, res) => {
  const db = requireSupabase(res)
  if (!db) return
  const { data: order, error } = await db.from('orders').select('*').eq('id', req.params.id).maybeSingle()
  if (error) return res.status(500).json({ error: error.message })
  if (!order) return res.status(404).json({ error: 'Order not found' })

  const { data: events, error: eventsError } = await db
    .from('order_stage_events')
    .select('*')
    .eq('order_id', req.params.id)
    .order('created_at', { ascending: true })
  if (eventsError) return res.status(500).json({ error: eventsError.message })

  res.json({ order, events })
})

router.patch('/:id', async (req, res) => {
  const db = requireSupabase(res)
  if (!db) return
  const allowed = [
    'customer_name', 'customer_email', 'phone', 'discipline', 'brief', 'sku',
    'customer_address', 'expected_ship_date', 'quoted_price',
  ]
  const patch = {}
  for (const key of allowed) if (key in (req.body || {})) patch[key] = req.body[key]
  patch.updated_at = new Date().toISOString()
  const { data, error } = await db.from('orders').update(patch).eq('id', req.params.id).select().maybeSingle()
  if (error) return res.status(400).json({ error: error.message })
  if (!data) return res.status(404).json({ error: 'Order not found' })
  res.json({ order: data })
})

// Advance the order to a new build stage, log it, and email the customer.
router.post('/:id/stage', async (req, res) => {
  const db = requireSupabase(res)
  if (!db) return
  const { stage, note, photo } = req.body || {}
  if (!STAGE_KEYS.includes(stage)) {
    return res.status(400).json({ error: `stage must be one of: ${STAGE_KEYS.join(', ')}` })
  }
  const { data: order, error: orderError } = await db.from('orders').select('*').eq('id', req.params.id).maybeSingle()
  if (orderError) return res.status(500).json({ error: orderError.message })
  if (!order) return res.status(404).json({ error: 'Order not found' })

  let photoUrl = null
  try {
    photoUrl = await uploadStagePhoto(order.id, photo)
  } catch (err) {
    return res.status(400).json({ error: err.message })
  }

  const { data: event, error: eventError } = await db
    .from('order_stage_events')
    .insert({ order_id: order.id, stage, note: note || null, photo_url: photoUrl })
    .select()
    .single()
  if (eventError) return res.status(400).json({ error: eventError.message })

  const { error: updateError } = await db
    .from('orders')
    .update({ status: stage, updated_at: new Date().toISOString() })
    .eq('id', order.id)
  if (updateError) return res.status(400).json({ error: updateError.message })

  let emailResult = { sent: false }
  try {
    await sendStageUpdateEmail({
      to: order.customer_email,
      customerName: order.customer_name,
      stage,
      note,
      orderId: order.id,
      orderNumber: order.order_number,
    })
    emailResult = { sent: true }
    await db.from('order_stage_events').update({ emailed_at: new Date().toISOString() }).eq('id', event.id)
  } catch (err) {
    emailResult = { sent: false, error: err.message }
  }

  res.json({ stage, label: stageLabel(stage), email: emailResult })
})

// Mark shipped: requires a tracking ID, sends the final email.
router.post('/:id/ship', async (req, res) => {
  const db = requireSupabase(res)
  if (!db) return
  const { trackingId, carrier } = req.body || {}
  if (!trackingId) return res.status(400).json({ error: 'trackingId is required' })

  const { data: order, error: orderError } = await db.from('orders').select('*').eq('id', req.params.id).maybeSingle()
  if (orderError) return res.status(500).json({ error: orderError.message })
  if (!order) return res.status(404).json({ error: 'Order not found' })

  const { error: updateError } = await db
    .from('orders')
    .update({ status: 'shipped', tracking_id: trackingId, carrier: carrier || null, updated_at: new Date().toISOString() })
    .eq('id', order.id)
  if (updateError) return res.status(400).json({ error: updateError.message })

  const { data: event } = await db
    .from('order_stage_events')
    .insert({ order_id: order.id, stage: 'shipped', note: carrier ? `Shipped via ${carrier}` : 'Shipped' })
    .select()
    .single()

  let emailResult = { sent: false }
  try {
    await sendShippedEmail({
      to: order.customer_email,
      customerName: order.customer_name,
      trackingId,
      carrier,
      orderId: order.id,
      orderNumber: order.order_number,
    })
    emailResult = { sent: true }
    if (event) await db.from('order_stage_events').update({ emailed_at: new Date().toISOString() }).eq('id', event.id)
  } catch (err) {
    emailResult = { sent: false, error: err.message }
  }

  res.json({ trackingId, email: emailResult })
})

// Order-confirmation email. Everything is filled in from the order; the admin
// only adjusts a few fields (ship window, payment, sender…) in the form.
//   GET  /:id/confirm            -> the pre-filled form values
//   POST /:id/confirm {…, preview: true} -> rendered preview, nothing sent
//   POST /:id/confirm {…}        -> sends it, with the build-sheet PDF attached
router.get('/:id/confirm', async (req, res) => {
  const db = requireSupabase(res)
  if (!db) return
  const { data: order, error } = await db.from('orders').select('*').eq('id', req.params.id).maybeSingle()
  if (error) return res.status(500).json({ error: error.message })
  if (!order) return res.status(404).json({ error: 'Order not found' })
  res.json({ defaults: confirmationDefaults(order), paymentMethods: PAYMENT_METHODS, alreadySentAt: order.confirmation_sent_at || null })
})

router.post('/:id/confirm', async (req, res) => {
  const db = requireSupabase(res)
  if (!db) return
  const { data: order, error: orderError } = await db.from('orders').select('*').eq('id', req.params.id).maybeSingle()
  if (orderError) return res.status(500).json({ error: orderError.message })
  if (!order) return res.status(404).json({ error: 'Order not found' })

  const { options, error: invalid } = cleanConfirmationOptions(order, req.body || {})
  if (invalid) return res.status(400).json({ error: invalid })
  const mail = renderConfirmation(order, options)
  if (req.body?.preview) return res.json({ subject: mail.subject, html: mail.html, text: mail.text, to: order.customer_email })

  let emailResult = { sent: false }
  try {
    const orderDate = new Date(order.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
    const buildSheetPdf = await generateBuildSheetPdf({
      orderRef: orderRefOf(order),
      customerName: order.customer_name,
      orderDate,
      summaryLines: options.summaryLines,
      amount: options.amount,
      shipping: options.shipping,
      readyWindow:
        options.readyFrom === options.readyTo
          ? `By ${formatDay(options.readyFrom)}`
          : `${formatDay(options.readyFrom)} – ${formatDay(options.readyTo)}`,
    })
    await sendOrderConfirmationEmail({
      to: order.customer_email,
      orderId: order.id,
      orderNumber: order.order_number,
      subject: mail.subject,
      html: mail.html,
      buildSheetPdf,
    })
    emailResult = { sent: true }
    // Keep the order record in step with what the customer was told.
    await db
      .from('orders')
      .update({
        confirmation_sent_at: new Date().toISOString(),
        quoted_price: options.amount,
        expected_ship_date: options.readyFrom,
      })
      .eq('id', order.id)
  } catch (err) {
    emailResult = { sent: false, error: err.message }
  }

  res.json({ email: emailResult })
})

// ── Conversation with the customer ──────────────────────────────────────
router.get('/:id/messages', async (req, res) => {
  const db = requireSupabase(res)
  if (!db) return
  const { data, error } = await db.from('order_messages').select('*').eq('order_id', req.params.id).order('created_at', { ascending: true })
  if (isMissingTable(error)) return res.json({ messages: [], needsMigration: true })
  if (error) return res.status(500).json({ error: error.message })
  res.json({ messages: data })
})

router.post('/:id/messages', async (req, res) => {
  const db = requireSupabase(res)
  if (!db) return
  const body = typeof req.body?.body === 'string' ? req.body.body.trim() : ''
  if (!body) return res.status(400).json({ error: 'Write a message first.' })
  if (body.length > 2000) return res.status(400).json({ error: 'Messages are limited to 2000 characters.' })
  const { data: order, error: orderError } = await db.from('orders').select('id, order_number, customer_name, customer_email').eq('id', req.params.id).maybeSingle()
  if (orderError) return res.status(500).json({ error: orderError.message })
  if (!order) return res.status(404).json({ error: 'Order not found' })

  const { data: message, error } = await db.from('order_messages').insert({ order_id: order.id, sender: 'admin', body }).select().single()
  if (isMissingTable(error)) return res.status(503).json({ error: MIGRATION_HINT })
  if (error) return res.status(400).json({ error: error.message })

  let email = { sent: false }
  if (req.body?.notify !== false) {
    try {
      await sendOrderMessageEmail({ to: order.customer_email, customerName: order.customer_name, orderId: order.id, orderNumber: order.order_number, body })
      await db.from('order_messages').update({ emailed_at: new Date().toISOString() }).eq('id', message.id)
      email = { sent: true }
    } catch (err) {
      email = { sent: false, error: err.message }
    }
  }
  res.status(201).json({ message, email })
})

export default router
