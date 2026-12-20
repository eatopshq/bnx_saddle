import { useState } from 'react'
import { generateInvoice } from '../lib/adminApi.js'
import { useConfirm } from './ConfirmDialog.jsx'
import './admin.css'

const EMPTY_ITEM = { description: '', qty: 1, unitPrice: '' }

export default function AdminInvoices() {
  const [confirm, confirmDialog] = useConfirm()
  const [customerName, setCustomerName] = useState('')
  const [customerEmail, setCustomerEmail] = useState('')
  const [items, setItems] = useState([{ ...EMPTY_ITEM }])
  const [notes, setNotes] = useState('')
  const [sendToCustomer, setSendToCustomer] = useState(false)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')

  function updateItem(i, field, value) {
    setItems((prev) => prev.map((it, idx) => (idx === i ? { ...it, [field]: value } : it)))
  }
  function addItem() {
    setItems((prev) => [...prev, { ...EMPTY_ITEM }])
  }
  function removeItem(i) {
    setItems((prev) => prev.filter((_, idx) => idx !== i))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const ok = await confirm({
      title: 'Generate this invoice?',
      message: sendToCustomer ? `The PDF will be emailed to ${customerEmail}.` : 'The PDF is generated for download only — nothing is emailed.',
      confirmLabel: 'Generate invoice',
    })
    if (!ok) return
    setBusy(true)
    setError('')
    setResult(null)
    try {
      const payload = {
        customerName,
        customerEmail,
        notes: notes || undefined,
        sendToCustomer,
        items: items
          .filter((it) => it.description.trim())
          .map((it) => ({ description: it.description, qty: Number(it.qty) || 1, unitPrice: Number(it.unitPrice) || 0 })),
      }
      const data = await generateInvoice(payload)
      setResult(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  function downloadPdf() {
    if (!result) return
    const link = document.createElement('a')
    link.href = `data:application/pdf;base64,${result.pdfBase64}`
    link.download = `${result.invoiceNumber}.pdf`
    link.click()
  }

  return (
    <div>
      <div className="bnx-admin__title-row">
        <h1>Custom Invoices</h1>
      </div>
      <p style={{ fontSize: '13.5px', opacity: 0.75, marginTop: '-8px', marginBottom: '20px' }}>
        For anything not tied to a catalog product — a repair, a bespoke order, freight billed separately.
        Generates a PDF you can download or email directly.
      </p>

      {error && <div className="bnx-admin__error">{error}</div>}

      <form className="bnx-admin-form" onSubmit={handleSubmit}>
        <div className="bnx-admin-form__row">
          <label>
            Customer name
            <input value={customerName} onChange={(e) => setCustomerName(e.target.value)} />
          </label>
          <label>
            Customer email
            <input type="email" value={customerEmail} onChange={(e) => setCustomerEmail(e.target.value)} />
          </label>
        </div>

        <div className="bnx-admin-section">
          <h3>Line items</h3>
          {items.map((item, i) => (
            <div className="bnx-admin-form__row" key={i} style={{ alignItems: 'flex-end' }}>
              <label style={{ flex: 3 }}>
                Description
                <input value={item.description} onChange={(e) => updateItem(i, 'description', e.target.value)} />
              </label>
              <label style={{ flex: 1 }}>
                Qty
                <input type="number" min="1" value={item.qty} onChange={(e) => updateItem(i, 'qty', e.target.value)} />
              </label>
              <label style={{ flex: 1 }}>
                Unit price
                <input type="number" step="0.01" min="0" value={item.unitPrice} onChange={(e) => updateItem(i, 'unitPrice', e.target.value)} />
              </label>
              {items.length > 1 && (
                <button type="button" className="bnx-admin-btn--secondary bnx-admin-btn" onClick={() => removeItem(i)}>
                  Remove
                </button>
              )}
            </div>
          ))}
          <button type="button" className="bnx-admin-btn--secondary bnx-admin-btn" onClick={addItem}>
            + Add line item
          </button>
        </div>

        <label>
          Notes (optional)
          <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </label>

        <label style={{ flexDirection: 'row', alignItems: 'center', gap: '8px' }}>
          <input type="checkbox" checked={sendToCustomer} onChange={(e) => setSendToCustomer(e.target.checked)} style={{ width: 'auto' }} />
          Email this invoice to the customer
        </label>

        <button className="bnx-admin-btn" type="submit" disabled={busy}>
          {busy ? 'Generating…' : 'Generate invoice'}
        </button>
      </form>

      {result && (
        <div className="bnx-order-detail__panel" style={{ marginTop: '20px' }}>
          <h3>{result.invoiceNumber}</h3>
          <p>Total: ${Number(result.total).toFixed(2)}</p>
          {result.email.sent && <p>Emailed to customer.</p>}
          {sendToCustomer && !result.email.sent && <p>Not emailed ({result.email.error || 'not configured'}).</p>}
          <button className="bnx-admin-btn" type="button" onClick={downloadPdf}>
            Download PDF
          </button>
        </div>
      )}
      {confirmDialog}
    </div>
  )
}
