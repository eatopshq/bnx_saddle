import { Router } from 'express'
import { requireAdmin } from '../lib/adminAuth.js'
import { generateInvoicePdf } from '../lib/pdf.js'
import { sendInvoiceEmail } from '../lib/mailer.js'

const router = Router()
router.use(requireAdmin)

// Custom invoices for anything not tied to a catalog SKU (a one-off repair,
// a bespoke order, freight billed separately, etc). Not persisted anywhere —
// generated on demand and either downloaded or emailed directly.
router.post('/', async (req, res) => {
  const { customerName, customerEmail, items, notes, sendToCustomer } = req.body || {}
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'At least one line item is required' })
  }
  if (items.some((i) => !i.description)) {
    return res.status(400).json({ error: 'Every line item needs a description' })
  }

  const invoiceNumber = `INV-${Date.now().toString(36).toUpperCase()}`
  const date = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })

  let pdf, total
  try {
    ;({ buffer: pdf, total } = await generateInvoicePdf({ invoiceNumber, customerName, customerEmail, date, items, notes }))
  } catch (err) {
    return res.status(500).json({ error: `Failed to generate PDF: ${err.message}` })
  }

  let emailResult = { sent: false }
  if (sendToCustomer) {
    if (!customerEmail) {
      emailResult = { sent: false, error: 'No customer email provided' }
    } else {
      try {
        await sendInvoiceEmail({ to: customerEmail, customerName, invoiceNumber, total, pdf })
        emailResult = { sent: true }
      } catch (err) {
        emailResult = { sent: false, error: err.message }
      }
    }
  }

  res.json({
    invoiceNumber,
    total,
    email: emailResult,
    pdfBase64: pdf.toString('base64'),
  })
})

export default router
