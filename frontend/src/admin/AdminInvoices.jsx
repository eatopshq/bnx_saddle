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

  const money = (n) => `$${Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  const lineTotal = (it) => (Number(it.qty) || 0) * (Number(it.unitPrice) || 0)
  const subtotal = items.reduce((sum, it) => sum + lineTotal(it), 0)
  const filledItems = items.filter((it) => it.description.trim()).length

  return (
    <div>
      <div className="bnx-admin__title-row">
        <h1>Custom Invoices</h1>
      </div>
      <p className="bnx-admin-hint" style={{ marginTop: -8, marginBottom: 20, maxWidth: 640 }}>
        For anything not tied to a catalog product — a repair, a bespoke order, freight billed separately.
        Generates a PDF you can download or email directly.
      </p>

      {error && <div className="bnx-admin__error" style={{ marginBottom: 16 }}>{error}</div>}

      <form className="bnx-invoice" onSubmit={handleSubmit}>
        <div className="bnx-invoice__main">
          <section className="bnx-invoice__card">
            <h3>Bill to</h3>
            <div className="bnx-invoice__two">
              <label>
                Customer name
                <input value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="Full name" />
              </label>
              <label>
                Customer email
                <input type="email" value={customerEmail} onChange={(e) => setCustomerEmail(e.target.value)} placeholder="name@example.com" />
              </label>
            </div>
          </section>

          <section className="bnx-invoice__card">
            <h3>Line items</h3>
            <div className="bnx-invoice__head" aria-hidden="true">
              <span>Description</span>
              <span>Qty</span>
              <span>Unit price</span>
              <span>Amount</span>
              <span />
            </div>
            {items.map((item, i) => (
              <div className="bnx-invoice__line" key={i}>
                <label data-label="Description">
                  <input aria-label="Description" value={item.description} onChange={(e) => updateItem(i, 'description', e.target.value)} placeholder="e.g. Saddle repair" />
                </label>
                <label data-label="Qty">
                  <input aria-label="Quantity" type="number" min="1" value={item.qty} onChange={(e) => updateItem(i, 'qty', e.target.value)} />
                </label>
                <label data-label="Unit price">
                  <input aria-label="Unit price" type="number" step="0.01" min="0" value={item.unitPrice} onChange={(e) => updateItem(i, 'unitPrice', e.target.value)} placeholder="0.00" />
                </label>
                <div className="bnx-invoice__amount" data-label="Amount">{money(lineTotal(item))}</div>
                {items.length > 1 ? (
                  <button type="button" className="bnx-admin-repeat__delete" onClick={() => removeItem(i)} aria-label="Remove line item" title="Remove line item">
                    ×
                  </button>
                ) : (
                  <span />
                )}
              </div>
            ))}
            <button type="button" className="bnx-invoice__add" onClick={addItem}>
              + Add line item
            </button>
          </section>

          <section className="bnx-invoice__card">
            <h3>Notes</h3>
            <label>
              <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Payment terms, shipping details, thank-you note… (optional)" />
            </label>
          </section>
        </div>

        <aside className="bnx-invoice__summary">
          <h3>Summary</h3>
          <div className="bnx-invoice__sumrow">
            <span>Items</span>
            <strong>{filledItems}</strong>
          </div>
          <div className="bnx-invoice__sumrow bnx-invoice__sumrow--total">
            <span>Total</span>
            <strong>{money(subtotal)}</strong>
          </div>

          <label className="bnx-invoice__check">
            <input type="checkbox" checked={sendToCustomer} onChange={(e) => setSendToCustomer(e.target.checked)} />
            <span>
              Email this invoice to the customer
              {sendToCustomer && !customerEmail && <em>Add the customer&rsquo;s email first.</em>}
            </span>
          </label>

          <button className="bnx-admin-btn" type="submit" disabled={busy}>
            {busy ? 'Generating…' : 'Generate invoice'}
          </button>
        </aside>
      </form>

      {result && (
        <div className="bnx-invoice__result" role="status">
          <div className="bnx-invoice__tick" aria-hidden="true">✓</div>
          <div className="bnx-invoice__result-body">
            <h3>{result.invoiceNumber}</h3>
            <p>Total {money(result.total)}</p>
            {result.email.sent && <p className="bnx-invoice__ok">Emailed to the customer.</p>}
            {sendToCustomer && !result.email.sent && <p className="bnx-invoice__warn">Not emailed ({result.email.error || 'not configured'}).</p>}
          </div>
          <button className="bnx-admin-btn" type="button" onClick={downloadPdf}>
            Download PDF
          </button>
        </div>
      )}
      {confirmDialog}
    </div>
  )
}
