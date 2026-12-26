import { useEffect, useState } from 'react'
import { getConfirmationDefaults, previewOrderConfirmation, sendOrderConfirmation } from '../lib/adminApi.js'
import { useConfirm } from './ConfirmDialog.jsx'
import './admin.css'

const SENDER_KEY = 'bnx-admin-sender'

/**
 * "Send order confirmation": every field is pre-filled from the order. The admin
 * adjusts what varies (ship window, payment, sender…), sees the live preview, then sends.
 */
export default function ConfirmationEmail({ orderId, onClose, onSent }) {
  const [form, setForm] = useState(null)
  const [methods, setMethods] = useState([])
  const [alreadySentAt, setAlreadySentAt] = useState(null)
  const [preview, setPreview] = useState(null)
  const [previewError, setPreviewError] = useState('')
  const [loadError, setLoadError] = useState('')
  const [sending, setSending] = useState(false)
  const [sendError, setSendError] = useState('')
  const [confirm, confirmDialog] = useConfirm()

  useEffect(() => {
    getConfirmationDefaults(orderId)
      .then((d) => {
        let sender = {}
        try {
          sender = JSON.parse(localStorage.getItem(SENDER_KEY)) || {}
        } catch {
          /* ignore */
        }
        setForm({ ...d.defaults, ...sender, summaryText: d.defaults.summaryLines.join('\n') })
        setMethods(d.paymentMethods)
        setAlreadySentAt(d.alreadySentAt)
      })
      .catch((err) => setLoadError(err.message))
  }, [orderId])

  const payload = (f) => ({
    firstName: f.firstName,
    amount: f.amount,
    paymentStatus: f.paymentStatus,
    paymentMethod: f.paymentMethod,
    shipping: f.shipping,
    buildTime: f.buildTime,
    readyFrom: f.readyFrom,
    readyTo: f.readyTo,
    requestApproval: f.requestApproval,
    extraNote: f.extraNote,
    senderName: f.senderName,
    senderTitle: f.senderTitle,
    summaryLines: f.summaryText.split('\n').map((l) => l.trim()).filter(Boolean),
  })

  // Live preview, a moment after the last keystroke.
  useEffect(() => {
    if (!form) return undefined
    const t = setTimeout(() => {
      previewOrderConfirmation(orderId, payload(form))
        .then((p) => {
          setPreview(p)
          setPreviewError('')
        })
        .catch((err) => setPreviewError(err.message))
    }, 450)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form, orderId])

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && !sending && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose, sending])

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))

  async function handleSend() {
    setSendError('')
    const ok = await confirm({
      title: alreadySentAt ? 'Send the confirmation again?' : 'Send this confirmation?',
      message: `It goes to ${preview?.to || 'the customer'} with the Custom Build Sheet PDF attached. The order's amount and expected ship date are updated to match.`,
      confirmLabel: 'Send email',
    })
    if (!ok) return
    setSending(true)
    try {
      try {
        localStorage.setItem(SENDER_KEY, JSON.stringify({ senderName: form.senderName, senderTitle: form.senderTitle }))
      } catch {
        /* ignore */
      }
      const r = await sendOrderConfirmation(orderId, payload(form))
      if (r.email.sent) onSent('Confirmation emailed, with the Custom Build Sheet attached.')
      else setSendError(`Not sent (${r.email.error || 'not configured'}).`)
    } catch (err) {
      setSendError(err.message)
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="bnx-modal bnx-modal--wide" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && !sending && onClose()}>
      <div className="bnx-confmail" role="dialog" aria-modal="true" aria-labelledby="bnx-confmail-title">
        <div className="bnx-confmail__head">
          <div>
            <h2 id="bnx-confmail-title">Order confirmation email</h2>
            <p>Filled in from the order — change only what&rsquo;s different, then send.</p>
          </div>
          <button type="button" className="bnx-confmail__x" onClick={onClose} aria-label="Close" disabled={sending}>
            ×
          </button>
        </div>

        {loadError && <div className="bnx-admin__error" style={{ margin: 20 }}>{loadError}</div>}
        {!form && !loadError && <div className="bnx-admin__loading">Loading…</div>}

        {form && (
          <div className="bnx-confmail__body">
            <div className="bnx-confmail__form bnx-admin-form">
              {alreadySentAt && (
                <div className="bnx-confmail__note">Last sent {new Date(alreadySentAt).toLocaleString()}. Sending again emails the customer a second time.</div>
              )}

              <div className="bnx-confmail__group">
                <h3>Shipping window</h3>
                <div className="bnx-admin-form__row">
                  <label>
                    Ready from
                    <input type="date" value={form.readyFrom} onChange={set('readyFrom')} required />
                  </label>
                  <label>
                    Ready by
                    <input type="date" value={form.readyTo} onChange={set('readyTo')} min={form.readyFrom} />
                  </label>
                </div>
                <div className="bnx-admin-form__row">
                  <label>
                    Build time
                    <input value={form.buildTime} onChange={set('buildTime')} placeholder="5–6 weeks" />
                  </label>
                  <label>
                    Shipping
                    <input value={form.shipping} onChange={set('shipping')} placeholder="Included" />
                  </label>
                </div>
              </div>

              <div className="bnx-confmail__group">
                <h3>Payment</h3>
                <div className="bnx-admin-form__row">
                  <label>
                    Amount (USD)
                    <input type="number" step="0.01" min="0" value={form.amount} onChange={set('amount')} required />
                  </label>
                  <label>
                    Status
                    <select value={form.paymentStatus} onChange={set('paymentStatus')}>
                      <option value="paid">Paid</option>
                      <option value="unpaid">Payment pending</option>
                    </select>
                  </label>
                  {form.paymentStatus === 'paid' && (
                    <label>
                      Received via
                      <select value={form.paymentMethod} onChange={set('paymentMethod')}>
                        {[...new Set([form.paymentMethod, ...methods])].map((m) => (
                          <option key={m}>{m}</option>
                        ))}
                      </select>
                    </label>
                  )}
                </div>
              </div>

              <div className="bnx-confmail__group">
                <h3>Saddle summary</h3>
                <label>
                  One line per item — taken from the order, edit freely
                  <textarea rows={8} value={form.summaryText} onChange={set('summaryText')} />
                </label>
                <label className="bnx-confmail__check">
                  <input type="checkbox" checked={form.requestApproval} onChange={set('requestApproval')} />
                  <span>Ask the customer to check the build sheet and reply &ldquo;Approved&rdquo;</span>
                </label>
                <label>
                  Extra note (optional)
                  <textarea rows={2} value={form.extraNote} onChange={set('extraNote')} placeholder="Anything specific to this order…" />
                </label>
              </div>

              <div className="bnx-confmail__group">
                <h3>Sign-off</h3>
                <div className="bnx-admin-form__row">
                  <label>
                    Customer&rsquo;s first name
                    <input value={form.firstName} onChange={set('firstName')} />
                  </label>
                  <label>
                    Your name
                    <input value={form.senderName} onChange={set('senderName')} />
                  </label>
                  <label>
                    Your title
                    <input value={form.senderTitle} onChange={set('senderTitle')} />
                  </label>
                </div>
              </div>
            </div>

            <div className="bnx-confmail__preview">
              <div className="bnx-confmail__preview-head">
                <span>Preview</span>
                {preview && <small>To: {preview.to}</small>}
              </div>
              {previewError && <div className="bnx-admin__error">{previewError}</div>}
              {preview && !previewError && (
                <>
                  <div className="bnx-confmail__subject">{preview.subject}</div>
                  <iframe title="Email preview" sandbox="" srcDoc={`<body style="margin:0;padding:18px;background:#f5efe3;font-family:Georgia,serif">${preview.html}</body>`} />
                </>
              )}
            </div>
          </div>
        )}

        {form && (
          <div className="bnx-confmail__foot">
            {sendError && <span className="bnx-confmail__err">{sendError}</span>}
            <button type="button" className="bnx-admin-btn bnx-admin-btn--secondary" onClick={onClose} disabled={sending}>
              Cancel
            </button>
            <button type="button" className="bnx-admin-btn" onClick={handleSend} disabled={sending || Boolean(previewError)}>
              {sending ? 'Sending…' : alreadySentAt ? 'Send again' : 'Send email'}
            </button>
          </div>
        )}
      </div>
      {confirmDialog}
    </div>
  )
}
