import { Router } from 'express'
import { requireSupabase } from '../lib/supabase.js'
import { splitVariants, computeTotal } from '../lib/pricing.js'
import { evaluateBuild, briefFromBuild } from '../lib/builder.js'
import { validateImages, uploadOrderImages, photoLines } from '../lib/orderImages.js'
import { getBuilderConfig } from '../lib/builderStore.js'
import { rateLimit } from '../lib/rateLimit.js'
import { trackToken } from '../lib/track.js'
import { sendOrderReceivedEmail } from '../lib/mailer.js'

const router = Router()
const trackPath = (id) => `/order/${id}?t=${trackToken(id)}`

// Customer-facing: creates a new order from the /custom funnel form.
// No auth — this is the public "submit a custom order brief" endpoint.
router.post('/', rateLimit({ windowMs: 60 * 60 * 1000, max: 20 }), async (req, res) => {
  const db = requireSupabase(res)
  if (!db) return
  const { name, email, phone, discipline, brief, sku, address, postalCode, paymentMethod, images, selections, build } = req.body || {}
  if (typeof name !== 'string' || typeof email !== 'string' || !name.trim() || !email.trim()) {
    return res.status(400).json({ error: 'name and email are required' })
  }
  if (name.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || email.length > 200) {
    return res.status(400).json({ error: 'Please enter a valid name and email address.' })
  }

  // Saddle orders (builder or a specific product) must carry a phone number and shipping address.
  if (build || sku) {
    const digits = typeof phone === 'string' ? phone.replace(/\D/g, '') : ''
    if (digits.length < 7) return res.status(400).json({ error: 'Please enter a valid phone number.' })
    if (typeof address !== 'string' || address.trim().length < 8) {
      return res.status(400).json({ error: 'Please enter your full shipping address.' })
    }
    if (typeof postalCode !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9 \-]{1,10}[A-Za-z0-9]$/.test(postalCode.trim())) {
      return res.status(400).json({ error: 'Please enter a valid ZIP / postal code.' })
    }
  }
  const imgCheck = validateImages(images)
  if (imgCheck.error) return res.status(400).json({ error: imgCheck.error })
  const PAYMENT_CHOICES = { paypal: 'PayPal', razorpay: 'Razorpay' }
  const payChoice = PAYMENT_CHOICES[String(paymentMethod || '').toLowerCase()] || null

  // Recompute the estimate from the catalog so the price in the brief can't be tampered with client-side.
  let fullBrief = brief || ''
  let skuTotal = null
  if (sku) {
    const { data: product } = await db.from('products').select('price, variants, variant_prices').eq('sku', sku).maybeSingle()
    if (product) {
      const { prices } = splitVariants(product.variants, product.variant_prices)
      const hasSelections = selections && typeof selections === 'object'
      skuTotal = computeTotal(product.price, prices, hasSelections ? selections : {})
      if (hasSelections) {
        fullBrief = [fullBrief, `Estimated total: $${skuTotal.toFixed(2)} (base $${Number(product.price).toFixed(2)})`]
          .filter(Boolean)
          .join('\n\n')
      }
    }
  }

  // Saddle-builder submissions: validate every option and re-price from the server-side config.
  let buildDiscipline = null
  let buildTotal = null
  if (build) {
    const result = evaluateBuild(build.styleId, build.selections, await getBuilderConfig())
    if (result.error) return res.status(400).json({ error: result.error })
    fullBrief = briefFromBuild(result, brief)
    buildDiscipline = 'barrel'
    buildTotal = result.total
  }
  if ((build || sku) && payChoice) fullBrief = [fullBrief, `Preferred payment method: ${payChoice} (nothing charged yet)`].filter(Boolean).join('\n\n')

  let photos = []
  if (imgCheck.items.length) {
    try {
      photos = await uploadOrderImages(db, imgCheck.items)
    } catch (err) {
      console.warn('[orders] photo upload failed:', err.message)
      return res.status(502).json({ error: 'We could not upload your photos just now. Please try again, or remove them and email them to us after ordering.' })
    }
    fullBrief = [fullBrief, ...photoLines(photos)].filter(Boolean).join('\n\n')
  }

  // A double-click or flaky-network retry must not create a second identical order.
  const { data: recent } = await db
    .from('orders')
    .select('*')
    .eq('customer_email', email.trim())
    .order('created_at', { ascending: false })
    .limit(5)
  const twin = (recent || []).find((o) => o.brief === (fullBrief || null) && Date.now() - Date.parse(o.created_at) < 2 * 60 * 1000)
  if (twin) return res.status(200).json({ order: { id: twin.id, orderNumber: twin.order_number || null, status: twin.status, receivedAt: twin.created_at, trackPath: trackPath(twin.id) }, duplicate: true })

  const { data: order, error } = await db
    .from('orders')
    .insert({
      customer_name: name.trim(),
      customer_email: email.trim(),
      phone: typeof phone === 'string' ? phone.trim().slice(0, 40) || null : null,
      discipline: buildDiscipline || discipline || null,
      brief: fullBrief || null,
      sku: sku || null,
      customer_address:
        typeof address === 'string' && address.trim()
          ? [address.trim().slice(0, 480), typeof postalCode === 'string' && postalCode.trim() ? `ZIP / Postal code: ${postalCode.trim().toUpperCase()}` : ''].filter(Boolean).join('\n')
          : null,
      quoted_price: buildTotal ?? skuTotal,
      status: 'received',
    })
    .select()
    .single()
  if (error) return res.status(400).json({ error: error.message })

  await db.from('order_stage_events').insert({
    order_id: order.id,
    stage: 'received',
    note: 'Order submitted.',
  })

  // Give the customer their order link by email right away (best effort — never blocks the order).
  sendOrderReceivedEmail({ to: order.customer_email, customerName: order.customer_name, orderId: order.id, orderNumber: order.order_number }).catch((err) =>
    console.warn('[orders] received-email not sent:', err.message),
  )

  res.status(201).json({
    order: { id: order.id, orderNumber: order.order_number || null, status: order.status, receivedAt: order.created_at, trackPath: trackPath(order.id) },
  })
})

export default router
