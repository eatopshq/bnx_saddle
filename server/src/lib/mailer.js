import nodemailer from 'nodemailer'
import { stageLabel } from './stages.js'
import { trackUrl } from './track.js'

/** Escape user-supplied text before it goes into an HTML email. */
export const esc = (v) =>
  String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')

const trackButton = (orderId) => `
    <p style="margin:20px 0 0;"><a href="${trackUrl(orderId)}" style="display:inline-block;background:#221912;color:#EAE0CF;text-decoration:none;font-family:'Courier New',monospace;font-size:12px;letter-spacing:0.12em;text-transform:uppercase;padding:12px 20px;border-radius:999px;">Track your order &amp; message us</a></p>`

let transporter = null

function getTransporter() {
  if (transporter) return transporter
  const user = process.env.GMAIL_USER
  const pass = process.env.GMAIL_APP_PASSWORD
  if (!user || !pass) return null
  transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: { user, pass },
  })
  return transporter
}

const wrap = (title, bodyHtml) => `
<div style="font-family:Georgia,'Times New Roman',serif;background:#EAE0CF;padding:32px 16px;">
  <div style="max-width:520px;margin:0 auto;background:#F5EFE3;border:1px solid rgba(176,134,55,0.35);border-radius:4px;overflow:hidden;">
    <div style="background:#221912;padding:24px 32px;">
      <div style="font-family:Georgia,serif;font-weight:600;font-size:20px;color:#EAE0CF;">Balius &amp; Xanthus</div>
      <div style="font-family:'Courier New',monospace;font-size:10px;letter-spacing:0.2em;color:#B08637;margin-top:2px;">SADDLERY</div>
    </div>
    <div style="padding:32px;">
      <h1 style="font-family:Georgia,serif;font-size:22px;color:#221912;margin:0 0 16px;">${title}</h1>
      ${bodyHtml}
    </div>
    <div style="padding:20px 32px;border-top:1px solid rgba(176,134,55,0.3);font-family:'Courier New',monospace;font-size:11px;color:#8A5A34;">
      India · +91-8853418666 · bnxsaddlery@gmail.com
    </div>
  </div>
</div>`

export async function sendStageUpdateEmail({ to, customerName, stage, note, orderId }) {
  const t = getTransporter()
  if (!t) {
    throw new Error('Email not configured (missing GMAIL_USER/GMAIL_APP_PASSWORD)')
  }
  const label = stageLabel(stage)
  const body = `
    <p style="font-size:15px;line-height:1.7;color:#221912;">Hi ${esc(customerName)},</p>
    <p style="font-size:15px;line-height:1.7;color:#221912;">Your saddle just moved to a new stage on the bench:</p>
    <div style="background:#EAE0CF;border-left:3px solid #B08637;padding:12px 16px;margin:16px 0;">
      <div style="font-family:'Courier New',monospace;font-size:11px;letter-spacing:0.1em;color:#B08637;text-transform:uppercase;">Now building</div>
      <div style="font-family:Georgia,serif;font-size:18px;color:#221912;margin-top:4px;">${label}</div>
      ${note ? `<p style="font-size:14px;color:#221912;opacity:0.85;margin:8px 0 0;">${esc(note)}</p>` : ''}
    </div>
    <p style="font-size:13px;color:#8A5A34;font-family:'Courier New',monospace;">Order ${orderId.slice(0, 8).toUpperCase()}</p>
    ${trackButton(orderId)}
  `
  return t.sendMail({
    from: `"Balius & Xanthus Saddlery" <${process.env.GMAIL_USER}>`,
    to,
    subject: `Your saddle is now in: ${label}`,
    html: wrap('Your build just moved forward.', body),
  })
}

export async function sendShippedEmail({ to, customerName, trackingId, carrier, orderId }) {
  const t = getTransporter()
  if (!t) {
    throw new Error('Email not configured (missing GMAIL_USER/GMAIL_APP_PASSWORD)')
  }
  const carrierName = carrier || 'DHL'
  const isDhl = carrierName.toUpperCase() === 'DHL'
  const body = `
    <p style="font-size:15px;line-height:1.7;color:#221912;">Hi ${esc(customerName)},</p>
    <p style="font-size:15px;line-height:1.7;color:#221912;">Exciting news, your saddle has been shipped and is now on the way to you via ${esc(carrierName)}.</p>
    <div style="background:#EAE0CF;border-left:3px solid #B08637;padding:12px 16px;margin:16px 0;">
      <div style="font-family:'Courier New',monospace;font-size:11px;letter-spacing:0.1em;color:#B08637;text-transform:uppercase;">Tracking number</div>
      <div style="font-family:'Courier New',monospace;font-size:18px;color:#221912;margin-top:4px;">${esc(trackingId)}</div>
      ${isDhl ? `<div style="font-size:13px;color:#221912;opacity:0.75;margin-top:8px;">You can track it here: <a href="https://www.dhl.com/in-en/home/tracking.html" style="color:#8A5A34;">dhl.com/tracking</a></div>` : ''}
    </div>
    <p style="font-size:15px;line-height:1.7;color:#221912;">If you have any questions while it's in transit, just reply to this email and we'll be happy to help. Thank you again for your order, we can't wait for you to receive it.</p>
    <p style="font-size:15px;line-height:1.7;color:#221912;">Warm regards,<br />Yatika<br />Sales Manager</p>
    <p style="font-size:13px;color:#8A5A34;font-family:'Courier New',monospace;">Order ${orderId.slice(0, 8).toUpperCase()}</p>
    ${trackButton(orderId)}
  `
  return t.sendMail({
    from: `"Balius & Xanthus Saddlery" <${process.env.GMAIL_USER}>`,
    to,
    subject: 'Your BNX Saddle Has Shipped! (DHL Tracking Inside and photos)',
    html: wrap('On its way.', body),
  })
}

export async function sendInvoiceEmail({ to, customerName, invoiceNumber, total, pdf }) {
  const t = getTransporter()
  if (!t) {
    throw new Error('Email not configured (missing GMAIL_USER/GMAIL_APP_PASSWORD)')
  }
  const body = `
    <p style="font-size:15px;line-height:1.7;color:#221912;">Hi ${customerName ? esc(customerName) : 'there'},</p>
    <p style="font-size:15px;line-height:1.7;color:#221912;">Please find attached invoice ${esc(invoiceNumber)}, totalling $${Number(total).toFixed(2)}.</p>
    <p style="font-size:15px;line-height:1.7;color:#221912;">Should you have any questions, just reply to this email.</p>
    <p style="font-size:15px;line-height:1.7;color:#221912;">Best regards,<br />Balius &amp; Xanthus Saddlery</p>
  `
  return t.sendMail({
    from: `"Balius & Xanthus Saddlery" <${process.env.GMAIL_USER}>`,
    to,
    subject: `Invoice ${invoiceNumber} — Balius & Xanthus Saddlery`,
    html: wrap('Your invoice.', body),
    attachments: [{ filename: `Invoice-${invoiceNumber}.pdf`, content: pdf, contentType: 'application/pdf' }],
  })
}

export async function sendOrderConfirmationEmail({
  to,
  customerName,
  orderId,
  itemDescription,
  price,
  orderDate,
  expectedShipDate,
  quotationPdf,
}) {
  const t = getTransporter()
  if (!t) {
    throw new Error('Email not configured (missing GMAIL_USER/GMAIL_APP_PASSWORD)')
  }
  const orderNo = orderId.slice(0, 8).toUpperCase()
  const body = `
    <p style="font-size:15px;line-height:1.7;color:#221912;">Dear ${esc(customerName)},</p>
    <p style="font-size:15px;line-height:1.7;color:#221912;">Thank you for your purchase order, ${orderNo}. We are pleased to confirm your order and provide the following details:</p>
    <div style="background:#EAE0CF;border-left:3px solid #B08637;padding:12px 16px;margin:16px 0;">
      <div style="font-family:'Courier New',monospace;font-size:11px;letter-spacing:0.1em;color:#B08637;text-transform:uppercase;">Order Summary</div>
      <table style="margin-top:8px;font-size:14px;color:#221912;">
        <tr><td style="opacity:0.6;padding-right:12px;">Item(s)</td><td>${esc(itemDescription)}</td></tr>
        <tr><td style="opacity:0.6;padding-right:12px;">Quantity</td><td>1 pc</td></tr>
        <tr><td style="opacity:0.6;padding-right:12px;">Price</td><td>$${Number(price).toFixed(2)}</td></tr>
        <tr><td style="opacity:0.6;padding-right:12px;">Order Date</td><td>${esc(orderDate)}</td></tr>
        <tr><td style="opacity:0.6;padding-right:12px;">Expected Shipping Date</td><td>${esc(expectedShipDate)}</td></tr>
        <tr><td style="opacity:0.6;padding-right:12px;">Shipping Details</td><td>Through DHL</td></tr>
      </table>
    </div>
    <p style="font-size:15px;line-height:1.7;color:#221912;">Should you have any questions or need further assistance, please feel free to reach out to us at bnxsaddlery@gmail.com or a message to our Facebook page. We have also attached the saddle quotation for you.</p>
    <p style="font-size:15px;line-height:1.7;color:#221912;">Once your order has shipped, we will send you tracking information. Keep in mind that the above-mentioned date is only an estimate. Actual delivery timelines may change.</p>
    <p style="font-size:15px;line-height:1.7;color:#221912;">Thank you for choosing Balius and Xanthus Saddlery. We appreciate your business and look forward to serving you.</p>
    <p style="font-size:15px;line-height:1.7;color:#221912;">Best regards,<br />Yatika<br />Sales Manager</p>
    ${trackButton(orderId)}
  `
  return t.sendMail({
    from: `"Balius & Xanthus Saddlery" <${process.env.GMAIL_USER}>`,
    to,
    subject: `Order Confirmation – ${orderNo}`,
    html: wrap('Order confirmed.', body),
    attachments: quotationPdf
      ? [{ filename: `Saddle-Quotation-${orderNo}.pdf`, content: quotationPdf, contentType: 'application/pdf' }]
      : [],
  })
}

/** A message from the workshop, shown in the customer's order thread. */
export async function sendOrderMessageEmail({ to, customerName, orderId, body }) {
  const t = getTransporter()
  if (!t) {
    throw new Error('Email not configured (missing GMAIL_USER/GMAIL_APP_PASSWORD)')
  }
  const html = `
    <p style="font-size:15px;line-height:1.7;color:#221912;">Hi ${esc(customerName)},</p>
    <p style="font-size:15px;line-height:1.7;color:#221912;">We have a message for you about your order:</p>
    <div style="background:#EAE0CF;border-left:3px solid #B08637;padding:12px 16px;margin:16px 0;font-size:15px;line-height:1.7;color:#221912;white-space:pre-wrap;">${esc(body)}</div>
    <p style="font-size:13px;color:#8A5A34;font-family:'Courier New',monospace;">Order ${orderId.slice(0, 8).toUpperCase()}</p>
    ${trackButton(orderId)}
  `
  return t.sendMail({
    from: `"Balius & Xanthus Saddlery" <${process.env.GMAIL_USER}>`,
    to,
    subject: `A message about your saddle order ${orderId.slice(0, 8).toUpperCase()}`,
    html: wrap('A message from the workshop.', html),
  })
}

/** Sent the moment an order is placed, so the customer always has their order link. */
export async function sendOrderReceivedEmail({ to, customerName, orderId }) {
  const t = getTransporter()
  if (!t) throw new Error('Email not configured (missing GMAIL_USER/GMAIL_APP_PASSWORD)')
  const html = `
    <p style="font-size:15px;line-height:1.7;color:#221912;">Hi ${esc(customerName)},</p>
    <p style="font-size:15px;line-height:1.7;color:#221912;">Thank you — we have your saddle order. We will confirm every detail with you within two business days; nothing is charged yet.</p>
    <p style="font-size:15px;line-height:1.7;color:#221912;">Need to change something? Open your order page and send us a message, or just reply to this email.</p>
    <p style="font-size:13px;color:#8A5A34;font-family:'Courier New',monospace;">Order ${orderId.slice(0, 8).toUpperCase()}</p>
    ${trackButton(orderId)}`
  return t.sendMail({
    from: `"Balius & Xanthus Saddlery" <${process.env.GMAIL_USER}>`,
    to,
    replyTo: process.env.GMAIL_USER,
    subject: `We received your saddle order ${orderId.slice(0, 8).toUpperCase()}`,
    html: wrap('Your order is in.', html),
  })
}

/** "Find my orders": every order on this email with its private tracking link. */
export async function sendOrderLinksEmail({ to, orders }) {
  const t = getTransporter()
  if (!t) throw new Error('Email not configured (missing GMAIL_USER/GMAIL_APP_PASSWORD)')
  const rows = orders
    .map(
      (o) => `<p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#221912;">
        <strong>${esc(o.ref)}</strong> · ${esc(o.label)}<br>
        <a href="${trackUrl(o.id)}" style="color:#8A5A34;">Open order page</a></p>`,
    )
    .join('')
  const html = `
    <p style="font-size:15px;line-height:1.7;color:#221912;">You asked for the links to your saddle orders. Here they are:</p>
    ${rows}
    <p style="font-size:13px;color:#8A5A34;">If you didn't ask for this, you can ignore this email.</p>`
  return t.sendMail({
    from: `"Balius & Xanthus Saddlery" <${process.env.GMAIL_USER}>`,
    to,
    subject: 'Your Balius & Xanthus order links',
    html: wrap('Your orders.', html),
  })
}

/** Heads-up to the workshop inbox when a customer writes in from their order page. */
export async function sendCustomerMessageAlert({ customerName, orderId, body }) {
  const t = getTransporter()
  if (!t) return null
  return t.sendMail({
    from: `"Balius & Xanthus Saddlery" <${process.env.GMAIL_USER}>`,
    to: process.env.GMAIL_USER,
    subject: `New customer message — order ${orderId.slice(0, 8).toUpperCase()}`,
    html: wrap(
      'New customer message.',
      `<p style="font-size:15px;color:#221912;"><strong>${esc(customerName)}</strong> wrote:</p><div style="background:#EAE0CF;border-left:3px solid #B08637;padding:12px 16px;font-size:15px;line-height:1.7;color:#221912;white-space:pre-wrap;">${esc(body)}</div><p style="font-size:13px;color:#8A5A34;">Reply from the admin panel → Orders → this order.</p>`,
    ),
  })
}
