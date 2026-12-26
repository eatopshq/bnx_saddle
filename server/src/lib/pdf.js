import PDFDocument from 'pdfkit'

const BRAND = { espresso: '#221912', brass: '#B08637', tan: '#8A5A34', hairline: '#D8C9A8' }

function collect(doc) {
  return new Promise((resolve, reject) => {
    const chunks = []
    doc.on('data', (chunk) => chunks.push(chunk))
    doc.on('end', () => resolve(Buffer.concat(chunks)))
    doc.on('error', reject)
    doc.end()
  })
}

const money = (n) => `$${Number(n || 0).toFixed(2)}`

/**
 * Shared line-item document layout, used for both the saddle quotation
 * attached to the order-confirmation email and the standalone custom
 * invoice tool. `items` is [{ description, qty, unitPrice }].
 */
function renderLineItemDocument({
  docTitle,
  refLabel,
  refValue,
  date,
  billTo,
  items,
  notes,
}) {
  const doc = new PDFDocument({ size: 'A4', margin: 50 })

  doc.font('Helvetica-Bold').fontSize(20).fillColor(BRAND.espresso).text('Balius & Xanthus Saddlery', { continued: false })
  doc.font('Helvetica').fontSize(9).fillColor(BRAND.brass).text('INDIA', { characterSpacing: 0.5 })
  doc.moveDown(1.2)

  doc.font('Helvetica-Bold').fontSize(15).fillColor(BRAND.espresso).text(docTitle)
  doc.moveDown(0.3)
  doc.font('Helvetica').fontSize(10).fillColor(BRAND.tan)
  doc.text(`${refLabel}: ${refValue}`)
  doc.text(`Date: ${date}`)
  if (billTo) {
    doc.moveDown(0.6)
    doc.font('Helvetica-Bold').fontSize(10).fillColor(BRAND.espresso).text('Bill To')
    doc.font('Helvetica').fontSize(10).fillColor(BRAND.espresso)
    billTo.forEach((line) => line && doc.text(line))
  }
  doc.moveDown(1)

  const tableTop = doc.y
  const col = { desc: 50, qty: 360, price: 420, total: 490 }
  doc.font('Helvetica-Bold').fontSize(9).fillColor(BRAND.espresso)
  doc.text('DESCRIPTION', col.desc, tableTop)
  doc.text('QTY', col.qty, tableTop)
  doc.text('PRICE', col.price, tableTop)
  doc.text('TOTAL', col.total, tableTop)
  doc.moveTo(50, tableTop + 14).lineTo(545, tableTop + 14).strokeColor(BRAND.hairline).stroke()

  let y = tableTop + 22
  let grandTotal = 0
  doc.font('Helvetica').fontSize(10).fillColor(BRAND.espresso)
  items.forEach((item) => {
    const qty = Number(item.qty) || 1
    const unitPrice = Number(item.unitPrice) || 0
    const lineTotal = qty * unitPrice
    grandTotal += lineTotal
    doc.text(item.description, col.desc, y, { width: 300 })
    doc.text(String(qty), col.qty, y)
    doc.text(money(unitPrice), col.price, y)
    doc.text(money(lineTotal), col.total, y)
    y += 22
  })

  doc.moveTo(50, y + 4).lineTo(545, y + 4).strokeColor(BRAND.hairline).stroke()
  doc.font('Helvetica-Bold').fontSize(11).fillColor(BRAND.espresso).text('TOTAL', col.price, y + 14)
  doc.text(money(grandTotal), col.total, y + 14)

  if (notes) {
    doc.moveDown(3)
    doc.font('Helvetica').fontSize(9).fillColor(BRAND.tan).text(notes, 50, doc.y, { width: 495 })
  }

  doc.font('Helvetica').fontSize(9).fillColor(BRAND.tan)
  doc.text('bnxsaddlery@gmail.com  ·  +91-8853418666  ·  bnxsaddlery.com', 50, 760, { width: 495, align: 'center' })

  return { doc, grandTotal }
}

/** The "saddle quotation" PDF attached to the order-confirmation email. */
export async function generateQuotationPdf({ orderId, customerName, itemDescription, price, orderDate }) {
  const { doc } = renderLineItemDocument({
    docTitle: 'Saddle Quotation',
    refLabel: 'Order No.',
    refValue: orderId,
    date: orderDate,
    billTo: [customerName],
    items: [{ description: itemDescription, qty: 1, unitPrice: price }],
  })
  return collect(doc)
}

/** The "Custom Build Sheet": every specification of the saddle, for the customer to check and approve. */
export async function generateBuildSheetPdf({ orderRef, customerName, orderDate, summaryLines, amount, readyWindow, shipping }) {
  const doc = new PDFDocument({ size: 'A4', margin: 50 })
  doc.font('Helvetica-Bold').fontSize(20).fillColor(BRAND.espresso).text('Balius & Xanthus Saddlery')
  doc.font('Helvetica').fontSize(9).fillColor(BRAND.brass).text('INDIA', { characterSpacing: 0.5 })
  doc.moveDown(1.2)
  doc.font('Helvetica-Bold').fontSize(16).fillColor(BRAND.espresso).text('Custom Build Sheet')
  doc.moveDown(0.3)
  doc.font('Helvetica').fontSize(10).fillColor(BRAND.tan)
  doc.text(`Order No.: ${orderRef}`)
  doc.text(`Date: ${orderDate}`)
  doc.text(`Prepared for: ${customerName}`)
  doc.moveDown(1)

  let y = doc.y
  doc.moveTo(50, y).lineTo(545, y).strokeColor(BRAND.hairline).stroke()
  y += 10
  for (const line of summaryLines) {
    const i = line.indexOf(':')
    const label = i > 0 ? line.slice(0, i) : ''
    const value = i > 0 ? line.slice(i + 1).trim() : line
    const h = Math.max(doc.heightOfString(value, { width: 330 }), 14)
    if (y + h > 720) {
      doc.addPage()
      y = 50
    }
    doc.font('Helvetica-Bold').fontSize(9).fillColor(BRAND.tan).text(label.toUpperCase(), 50, y + 1, { width: 150 })
    doc.font('Helvetica').fontSize(10.5).fillColor(BRAND.espresso).text(value, 215, y, { width: 330 })
    y += h + 9
    doc.moveTo(50, y - 4).lineTo(545, y - 4).strokeColor(BRAND.hairline).stroke()
  }
  y += 8
  doc.font('Helvetica-Bold').fontSize(9).fillColor(BRAND.tan).text('SHIPPING', 50, y, { width: 150 })
  doc.font('Helvetica').fontSize(10.5).fillColor(BRAND.espresso).text(shipping, 215, y, { width: 330 })
  y += 20
  doc.font('Helvetica-Bold').fontSize(9).fillColor(BRAND.tan).text('READY', 50, y, { width: 150 })
  doc.font('Helvetica').fontSize(10.5).fillColor(BRAND.espresso).text(readyWindow, 215, y, { width: 330 })
  y += 20
  doc.font('Helvetica-Bold').fontSize(9).fillColor(BRAND.tan).text('TOTAL', 50, y, { width: 150 })
  doc.font('Helvetica-Bold').fontSize(12).fillColor(BRAND.espresso).text(money(amount), 215, y, { width: 330 })

  doc.font('Helvetica').fontSize(9).fillColor(BRAND.tan)
  doc.text('Please check every detail and reply to the confirmation email with any changes, or "Approved" to begin production.', 50, 730, { width: 495, align: 'center' })
  doc.text('bnxsaddlery@gmail.com  ·  +91-8853418666', 50, 760, { width: 495, align: 'center' })
  return collect(doc)
}

/** A standalone, line-itemized invoice for anything not tied to a catalog SKU. */
export async function generateInvoicePdf({ invoiceNumber, customerName, customerEmail, date, items, notes }) {
  const { doc, grandTotal } = renderLineItemDocument({
    docTitle: 'Invoice',
    refLabel: 'Invoice No.',
    refValue: invoiceNumber,
    date,
    billTo: [customerName, customerEmail].filter(Boolean),
    items,
    notes,
  })
  const buffer = await collect(doc)
  return { buffer, total: grandTotal }
}
