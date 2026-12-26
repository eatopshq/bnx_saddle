// Builds the customer's order-confirmation email from an order row.
// Everything is filled in automatically from the order; the admin only adjusts
// the few things that vary (ship window, payment, sender…) before sending.
import { esc } from './mailer.js'

const DAY = 24 * 60 * 60 * 1000

export const PAYMENT_METHODS = ['PayPal', 'Razorpay', 'Bank transfer', 'Credit/debit card', 'Wise', 'Cash', 'Other']

const isoDate = (d) => new Date(d).toISOString().slice(0, 10)
const parseDay = (iso) => new Date(`${String(iso).slice(0, 10)}T00:00:00Z`)
const money = (n) => `$${Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

/** "19 Jan 2027" */
export const formatDay = (iso) =>
  parseDay(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })

export const orderRefOf = (order) => order.order_number || order.id.slice(0, 8).toUpperCase()

export function itemDescriptionOf(order) {
  const builderStyle = /Custom barrel saddle builder — (.+)/.exec(order.brief || '')?.[1]?.trim()
  if (order.sku) return `${order.sku}${order.discipline ? ` — ${order.discipline} saddle` : ''}`
  if (builderStyle) return `Custom ${builderStyle} Barrel Saddle`
  if (order.discipline) return `Custom ${order.discipline} saddle`
  return 'Custom saddle'
}

/** "Label: value" lines pulled out of the order brief (builder or customizer), prices stripped. */
export function summaryLinesFromBrief(order) {
  const lines = [`Saddle model: ${itemDescriptionOf(order)}`]
  const skip = /^(base price|estimated total|configuration|custom barrel saddle builder|[a-z ]*photo \d|preferred payment)/i
  for (const raw of String(order.brief || '').split('\n')) {
    const line = raw.trim()
    const m = /^([A-Za-z][^:]{1,40}):\s*(.+)$/.exec(line)
    if (!m || skip.test(line)) continue
    const value = m[2].replace(/\s*\(\+\$[\d.,]+\)\s*$/, '').trim()
    if (value) lines.push(`${m[1].trim()}: ${value}`)
  }
  return lines
}

/** Sensible starting values for the confirmation form. */
export function confirmationDefaults(order) {
  const from = order.expected_ship_date ? isoDate(parseDay(order.expected_ship_date)) : ''
  const to = from ? isoDate(new Date(parseDay(from).getTime() + 7 * DAY)) : ''
  let buildTime = '5–6 weeks'
  if (from) {
    const placed = new Date(order.created_at).getTime()
    const lo = Math.max(1, Math.round((parseDay(from).getTime() - placed) / (7 * DAY)))
    const hi = Math.max(lo + 1, Math.ceil((parseDay(to).getTime() - placed) / (7 * DAY)))
    buildTime = `${lo}–${hi} weeks`
  }
  return {
    to: order.customer_email,
    firstName: String(order.customer_name || '').trim().split(/\s+/)[0] || 'there',
    orderRef: orderRefOf(order),
    amount: order.quoted_price != null ? Number(order.quoted_price) : '',
    paymentStatus: 'paid', // paid | unpaid
    paymentMethod: 'PayPal',
    summaryLines: summaryLinesFromBrief(order),
    shipping: 'Included',
    buildTime,
    readyFrom: from,
    readyTo: to,
    requestApproval: true,
    extraNote: '',
    senderName: 'Yatika',
    senderTitle: 'Sales Manager',
  }
}

/** Validates the edited form and returns the cleaned values (or an error string). */
export function cleanConfirmationOptions(order, input = {}) {
  const d = confirmationDefaults(order)
  const o = { ...d }
  const str = (v, max = 200) => String(v ?? '').trim().slice(0, max)
  if (input.firstName !== undefined) o.firstName = str(input.firstName, 60) || d.firstName
  if (input.amount !== undefined && input.amount !== '') o.amount = Number(input.amount)
  if (input.paymentStatus !== undefined) o.paymentStatus = input.paymentStatus === 'unpaid' ? 'unpaid' : 'paid'
  if (input.paymentMethod !== undefined) o.paymentMethod = str(input.paymentMethod, 40) || d.paymentMethod
  if (input.shipping !== undefined) o.shipping = str(input.shipping, 80) || d.shipping
  if (input.buildTime !== undefined) o.buildTime = str(input.buildTime, 40) || d.buildTime
  if (input.readyFrom !== undefined) o.readyFrom = str(input.readyFrom, 10)
  if (input.readyTo !== undefined) o.readyTo = str(input.readyTo, 10)
  if (input.requestApproval !== undefined) o.requestApproval = Boolean(input.requestApproval)
  if (input.extraNote !== undefined) o.extraNote = str(input.extraNote, 1000)
  if (input.senderName !== undefined) o.senderName = str(input.senderName, 60) || d.senderName
  if (input.senderTitle !== undefined) o.senderTitle = str(input.senderTitle, 60)
  if (Array.isArray(input.summaryLines)) {
    o.summaryLines = input.summaryLines.map((l) => str(l, 200)).filter(Boolean).slice(0, 40)
  }

  if (!Number.isFinite(o.amount) || o.amount < 0) return { error: 'Enter the order amount before sending the confirmation email' }
  const dateOk = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(parseDay(v).getTime())
  if (!dateOk(o.readyFrom)) return { error: 'Set an expected shipping date before sending the confirmation email' }
  if (!o.readyTo) o.readyTo = o.readyFrom
  if (!dateOk(o.readyTo) || parseDay(o.readyTo) < parseDay(o.readyFrom)) {
    return { error: 'The "ready by" date must be on or after the start of the shipping window' }
  }
  return { options: o }
}

/** The email, as subject + HTML body (wrapped in the brand frame by the mailer) + plain text. */
export function renderConfirmation(order, o) {
  const ref = orderRefOf(order)
  const paidLine =
    o.paymentStatus === 'paid'
      ? `This email confirms your order #${ref} and your payment of ${money(o.amount)} (USD), received via ${o.paymentMethod}.`
      : `This email confirms your order #${ref}. The total is ${money(o.amount)} (USD); we will begin production once payment is received.`
  const totalLine = `Total: ${money(o.amount)} (${o.paymentStatus === 'paid' ? 'paid' : 'payment pending'})`

  const bullets = [...o.summaryLines, `Shipping: ${o.shipping}`, totalLine]
  const window = o.readyFrom === o.readyTo ? `by ${formatDay(o.readyFrom)}` : `between ${formatDay(o.readyFrom)} and ${formatDay(o.readyTo)}`
  const timing = `Your saddle is made to order and takes ${o.buildTime} to build, so we expect it to be ready ${window}. We'll send you the tracking details as soon as it ships.`

  const lettering = o.summaryLines.find((l) => /^letter/i.test(l))?.split(':').slice(1).join(':').trim()
  const lettered = lettering && lettering.length <= 30 && !/^(no|none)\b/i.test(lettering) ? lettering.split(/\s+(?:in|on)\s+/i)[0] : ''
  const approval = o.requestApproval
    ? `Please check every detail on the build sheet carefully${lettered ? `, including the spelling of ${lettered}` : ''}, and reply with any changes. If everything is correct, simply reply "Approved" and we'll carry on with production.`
    : ''

  const paras = [
    `Hello ${o.firstName},`,
    `Thank you so much for your order with Balius and Xanthus Saddlery! ${paidLine}`,
    'Please find your Custom Build Sheet attached. Here is a quick summary of your saddle:',
  ]
  const closing = ['Thank you again for choosing us - we can\'t wait for you to ride in it!']
  const tail = ['Warm regards,', o.senderName, o.senderTitle, 'Balius and Xanthus Saddlery'].filter(Boolean)

  const text = [
    paras.join('\n\n'),
    bullets.map((b) => `- ${b}`).join('\n'),
    [timing, approval, o.extraNote, ...closing].filter(Boolean).join('\n\n'),
    tail.join('\n'),
  ].join('\n\n')

  const p = (t) => `<p style="font-size:15px;line-height:1.7;color:#221912;margin:0 0 14px;">${esc(t)}</p>`
  const html = [
    ...paras.map(p),
    `<ul style="font-size:15px;line-height:1.75;color:#221912;margin:0 0 16px;padding-left:20px;">${bullets.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>`,
    p(timing),
    approval && p(approval),
    o.extraNote && `<div style="background:#EAE0CF;border-left:3px solid #B08637;padding:12px 16px;margin:0 0 16px;font-size:15px;line-height:1.7;color:#221912;white-space:pre-wrap;">${esc(o.extraNote)}</div>`,
    ...closing.map(p),
    `<p style="font-size:15px;line-height:1.7;color:#221912;margin:18px 0 0;">Warm regards,<br>${tail
      .slice(1)
      .map((l, i) => (i === 0 ? `<strong>${esc(l)}</strong>` : esc(l)))
      .join('<br>')}</p>`,
  ]
    .filter(Boolean)
    .join('\n')

  return { subject: `Order Confirmation – ${ref}`, html, text }
}
