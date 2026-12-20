import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getAdminOrder, advanceStage, shipOrder, updateOrder, sendOrderConfirmation, listOrderMessages, sendOrderMessage } from '../lib/adminApi.js'
import { STAGES, nextStage, stageLabel } from './stageMeta.js'
import { useConfirm } from './ConfirmDialog.jsx'
import './admin.css'

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

export default function AdminOrderDetail() {
  const { id } = useParams()
  const [order, setOrder] = useState(null)
  const [events, setEvents] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  const [stageChoice, setStageChoice] = useState('')
  const [note, setNote] = useState('')
  const [photoFile, setPhotoFile] = useState(null)
  const [stageBusy, setStageBusy] = useState(false)
  const [stageMessage, setStageMessage] = useState('')

  const [trackingId, setTrackingId] = useState('')
  const [carrier, setCarrier] = useState('')
  const [shipBusy, setShipBusy] = useState(false)
  const [shipMessage, setShipMessage] = useState('')

  const [customerName, setCustomerName] = useState('')
  const [customerEmail, setCustomerEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [discipline, setDiscipline] = useState('')
  const [skuValue, setSkuValue] = useState('')
  const [address, setAddress] = useState('')
  const [expectedShipDate, setExpectedShipDate] = useState('')
  const [quotedPrice, setQuotedPrice] = useState('')
  const [detailsBusy, setDetailsBusy] = useState(false)
  const [detailsMessage, setDetailsMessage] = useState('')

  const [messages, setMessages] = useState([])
  const [messagesNeedMigration, setMessagesNeedMigration] = useState(false)
  const [draft, setDraft] = useState('')
  const [notify, setNotify] = useState(true)
  const [msgBusy, setMsgBusy] = useState(false)
  const [msgNote, setMsgNote] = useState('')

  const [confirm, confirmDialog] = useConfirm()
  const [confirmBusy, setConfirmBusy] = useState(false)
  const [confirmMessage, setConfirmMessage] = useState('')

  function load() {
    return getAdminOrder(id)
      .then((data) => {
        setOrder(data.order)
        setEvents(data.events || [])
        setStageChoice(nextStage(data.order.status) || data.order.status)
        setCustomerName(data.order.customer_name || '')
        setCustomerEmail(data.order.customer_email || '')
        setPhone(data.order.phone || '')
        setDiscipline(data.order.discipline || '')
        setSkuValue(data.order.sku || '')
        setAddress(data.order.customer_address || '')
        setExpectedShipDate(data.order.expected_ship_date || '')
        setQuotedPrice(data.order.quoted_price != null ? String(data.order.quoted_price) : '')
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  // Conversation refreshes on its own so new customer replies appear without a reload.
  useEffect(() => {
    let live = true
    const pull = () =>
      listOrderMessages(id)
        .then((d) => {
          if (!live) return
          setMessages(d.messages)
          setMessagesNeedMigration(Boolean(d.needsMigration))
        })
        .catch(() => {})
    pull()
    const t = setInterval(() => !document.hidden && pull(), 20000)
    return () => {
      live = false
      clearInterval(t)
    }
  }, [id])

  async function handleSendMessage(e) {
    e.preventDefault()
    if (!draft.trim()) return
    const ok = await confirm({
      title: 'Send this message?',
      message: notify ? `It will be saved to the conversation and emailed to ${order.customer_email}.` : 'It will be saved to the conversation only — the customer will not be emailed.',
      confirmLabel: 'Send message',
    })
    if (!ok) return
    setMsgBusy(true)
    setMsgNote('')
    try {
      const r = await sendOrderMessage(id, draft.trim(), notify)
      setDraft('')
      setMsgNote(!notify ? 'Saved (customer not emailed).' : r.email.sent ? 'Sent — the customer was emailed.' : `Saved, but the email did not send (${r.email.error || 'not configured'}).`)
      setMessages((m) => [...m, r.message])
    } catch (err) {
      setMsgNote(err.message)
    } finally {
      setMsgBusy(false)
    }
  }

  async function handleAdvanceStage(e) {
    e.preventDefault()
    const ok = await confirm({
      title: `Move order to “${stageLabel(stageChoice)}”?`,
      message: `The customer gets an email about this update${photoFile ? ' with your photo' : ''}.`,
      confirmLabel: 'Update & email',
    })
    if (!ok) return
    setStageBusy(true)
    setStageMessage('')
    try {
      const photo = photoFile ? await fileToDataUrl(photoFile) : undefined
      const result = await advanceStage(id, stageChoice, note, photo)
      setNote('')
      setPhotoFile(null)
      setStageMessage(result.email.sent ? `Updated to "${result.label}" — email sent.` : `Updated to "${result.label}" — email not sent (${result.email.error || 'not configured'}).`)
      await load()
    } catch (err) {
      setError(err.message)
    } finally {
      setStageBusy(false)
    }
  }

  async function handleSaveDetails(e) {
    e.preventDefault()
    const ok = await confirm({
      title: 'Save order details?',
      message: 'This overwrites the customer, address, amount and shipping date on this order.',
      confirmLabel: 'Save details',
    })
    if (!ok) return
    setDetailsBusy(true)
    setDetailsMessage('')
    try {
      await updateOrder(id, {
        customer_name: customerName,
        customer_email: customerEmail,
        phone: phone || null,
        discipline: discipline || null,
        sku: skuValue || null,
        customer_address: address || null,
        expected_ship_date: expectedShipDate || null,
        quoted_price: quotedPrice === '' ? null : Number(quotedPrice),
      })
      setDetailsMessage('Saved.')
      await load()
    } catch (err) {
      setDetailsMessage(err.message)
    } finally {
      setDetailsBusy(false)
    }
  }

  async function handleSendConfirmation() {
    const ok = await confirm({
      title: order.confirmation_sent_at ? 'Re-send the order confirmation?' : 'Send the order confirmation?',
      message: `Emails ${order.customer_email} with the saddle-quotation PDF attached.`,
      confirmLabel: 'Send email',
    })
    if (!ok) return
    setConfirmBusy(true)
    setConfirmMessage('')
    try {
      const result = await sendOrderConfirmation(id)
      setConfirmMessage(result.email.sent ? 'Confirmation emailed, with quotation PDF attached.' : `Not sent (${result.email.error || 'not configured'}).`)
      await load()
    } catch (err) {
      setConfirmMessage(err.message)
    } finally {
      setConfirmBusy(false)
    }
  }

  async function handleShip(e) {
    e.preventDefault()
    if (!trackingId.trim()) return
    const ok = await confirm({
      title: isShipped ? 'Update tracking and re-email?' : 'Mark as shipped?',
      message: `Tracking ID ${trackingId.trim()} will be emailed to ${order.customer_email}.`,
      confirmLabel: isShipped ? 'Update & email' : 'Mark shipped',
    })
    if (!ok) return
    setShipBusy(true)
    setShipMessage('')
    try {
      const result = await shipOrder(id, trackingId.trim(), carrier.trim())
      setShipMessage(result.email.sent ? 'Tracking ID emailed to customer.' : `Saved, but email not sent (${result.email.error || 'not configured'}).`)
      await load()
    } catch (err) {
      setError(err.message)
    } finally {
      setShipBusy(false)
    }
  }

  if (loading) return <div className="bnx-admin__loading">Loading order…</div>
  if (error && !order) return <div className="bnx-admin__error">{error}</div>
  if (!order) return null

  const isShipped = order.status === 'shipped'

  return (
    <div>
      <div className="bnx-admin__title-row">
        <div className="bnx-admin__title-left">
          <Link to="/admin/orders" className="bnx-admin-back" aria-label="Back to orders" title="Back to orders">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M19 12H5M12 19l-7-7 7-7" /></svg>
          </Link>
          <h1>{order.customer_name}</h1>
        </div>
      </div>

      {error && <div className="bnx-admin__error">{error}</div>}

      <div className="bnx-order-detail__grid">
        <div>
          <div className="bnx-order-detail__panel">
            <h3>Customer</h3>
            <div className="bnx-order-detail__field">
              <span>Name</span>
              <span>{order.customer_name}</span>
            </div>
            <div className="bnx-order-detail__field">
              <span>Email</span>
              <span>{order.customer_email}</span>
            </div>
            <div className="bnx-order-detail__field">
              <span>Phone</span>
              <span>{order.phone || '—'}</span>
            </div>
            <div className="bnx-order-detail__field">
              <span>Address</span>
              <span>{order.customer_address || '—'}</span>
            </div>
            <div className="bnx-order-detail__field">
              <span>Discipline</span>
              <span>{order.discipline || '—'}</span>
            </div>
            <div className="bnx-order-detail__field">
              <span>SKU</span>
              <span>{order.sku || '—'}</span>
            </div>
            <div className="bnx-order-detail__field">
              <span>Brief</span>
              <span>{order.brief || '—'}</span>
            </div>
            <div className="bnx-order-detail__field">
              <span>Current stage</span>
              <span className={`bnx-admin__badge bnx-admin__badge--${order.status}`}>{stageLabel(order.status)}</span>
            </div>
            {order.tracking_id && (
              <div className="bnx-order-detail__field">
                <span>Tracking ID</span>
                <span>{order.tracking_id}{order.carrier ? ` (${order.carrier})` : ''}</span>
              </div>
            )}
          </div>

          <div className="bnx-order-detail__panel">
            <h3>Build history</h3>
            {events.length === 0 && <div className="bnx-admin__empty">No stage updates yet.</div>}
            <div className="bnx-timeline">
              {events.map((ev) => (
                <div className="bnx-timeline__item" key={ev.id}>
                  <div className="bnx-timeline__dot" />
                  <div>
                    <div className="bnx-timeline__stage">{stageLabel(ev.stage)}</div>
                    <div className="bnx-timeline__meta">
                      {new Date(ev.created_at).toLocaleString()} {ev.emailed_at ? '· emailed' : '· not emailed'}
                    </div>
                    {ev.note && <div className="bnx-timeline__note">{ev.note}</div>}
                    {ev.photo_url && (
                      <a href={ev.photo_url} target="_blank" rel="noreferrer">
                        <img src={ev.photo_url} alt={`${stageLabel(ev.stage)} photo`} className="bnx-timeline__photo" />
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bnx-order-detail__panel">
            <h3>Conversation</h3>
            {messagesNeedMigration && (
              <div className="bnx-admin__error">Messaging needs database migration 004 (supabase/migrations/004_content_backend.sql).</div>
            )}
            {!messagesNeedMigration && messages.length === 0 && <div className="bnx-admin__empty">No messages yet.</div>}
            <div className="bnx-convo">
              {messages.map((m) => (
                <div key={m.id} className={`bnx-convo__msg bnx-convo__msg--${m.sender}`}>
                  <div className="bnx-convo__body">{m.body}</div>
                  <div className="bnx-convo__meta">
                    {m.sender === 'admin' ? 'You' : order.customer_name} · {new Date(m.created_at).toLocaleString()}
                  </div>
                </div>
              ))}
            </div>
            {!messagesNeedMigration && (
              <form className="bnx-admin-form" onSubmit={handleSendMessage} style={{ marginTop: 12 }}>
                <label>
                  Message to the customer
                  <textarea rows={3} maxLength={2000} value={draft} onChange={(e) => setDraft(e.target.value)} />
                </label>
                <label style={{ flexDirection: 'row', alignItems: 'center', gap: 8, fontSize: 13 }}>
                  <input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} />
                  Email it to the customer (with a link to their order page)
                </label>
                <button className="bnx-admin-btn" type="submit" disabled={msgBusy || !draft.trim()}>
                  {msgBusy ? 'Sending…' : 'Send message'}
                </button>
                {msgNote && <div style={{ fontSize: 13, opacity: 0.75 }}>{msgNote}</div>}
              </form>
            )}
          </div>
        </div>

        <div>
          <div className="bnx-order-detail__panel">
            <h3>Order details</h3>
            <form className="bnx-admin-form" onSubmit={handleSaveDetails}>
              <label>
                Customer name
                <input value={customerName} onChange={(e) => setCustomerName(e.target.value)} required />
              </label>
              <label>
                Email
                <input type="email" value={customerEmail} onChange={(e) => setCustomerEmail(e.target.value)} required />
              </label>
              <label>
                Phone
                <input value={phone} onChange={(e) => setPhone(e.target.value)} />
              </label>
              <label>
                Discipline
                <input value={discipline} onChange={(e) => setDiscipline(e.target.value)} placeholder="e.g. barrel" />
              </label>
              <label>
                Product code (SKU)
                <input value={skuValue} onChange={(e) => setSkuValue(e.target.value)} placeholder="Leave blank for a custom build" />
              </label>
              <label>
                Shipping address
                <textarea rows={2} value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Street, city, state/province, postal code, country" />
              </label>
              <label>
                Expected shipping date
                <input type="date" value={expectedShipDate} onChange={(e) => setExpectedShipDate(e.target.value)} />
              </label>
              <label>
                Order amount (USD)
                <input type="number" step="0.01" min="0" value={quotedPrice} onChange={(e) => setQuotedPrice(e.target.value)} placeholder="e.g. 725.00" />
              </label>
              <button className="bnx-admin-btn" type="submit" disabled={detailsBusy}>
                {detailsBusy ? 'Saving…' : 'Save details'}
              </button>
              {detailsMessage && <div style={{ fontSize: '13px', opacity: 0.75 }}>{detailsMessage}</div>}
            </form>
            <div style={{ marginTop: '16px', paddingTop: '16px', borderTop: '1px solid var(--hairline-soft)' }}>
              <button className="bnx-admin-btn bnx-admin-btn--secondary" type="button" onClick={handleSendConfirmation} disabled={confirmBusy}>
                {confirmBusy ? 'Sending…' : order.confirmation_sent_at ? 'Re-send order confirmation' : 'Send order confirmation'}
              </button>
              <div style={{ fontSize: '13px', opacity: 0.75, marginTop: '8px' }}>
                {order.confirmation_sent_at
                  ? `Last sent ${new Date(order.confirmation_sent_at).toLocaleString()}.`
                  : 'Requires an order amount and expected shipping date. Emails the customer with a saddle-quotation PDF attached.'}
              </div>
              {confirmMessage && <div style={{ fontSize: '13px', opacity: 0.75, marginTop: '4px' }}>{confirmMessage}</div>}
            </div>
          </div>

          <div className="bnx-order-detail__panel">
            <h3>Update stage</h3>
            <form className="bnx-admin-form" onSubmit={handleAdvanceStage}>
              <label>
                Stage
                <select value={stageChoice} onChange={(e) => setStageChoice(e.target.value)}>
                  {STAGES.map((s) => (
                    <option key={s.key} value={s.key}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Note to customer (optional)
                <textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Any detail worth sharing…" />
              </label>
              <label>
                Photo (optional)
                <input type="file" accept="image/*" onChange={(e) => setPhotoFile(e.target.files?.[0] || null)} />
              </label>
              <button className="bnx-admin-btn" type="submit" disabled={stageBusy}>
                {stageBusy ? 'Sending…' : 'Update stage & email customer'}
              </button>
              {stageMessage && <div style={{ fontSize: '13px', opacity: 0.75 }}>{stageMessage}</div>}
            </form>
          </div>

          <div className="bnx-order-detail__panel">
            <h3>Ship &amp; send tracking ID</h3>
            <form className="bnx-admin-form" onSubmit={handleShip}>
              <label>
                Tracking ID
                <input value={trackingId} onChange={(e) => setTrackingId(e.target.value)} placeholder="e.g. IN123456789" required />
              </label>
              <label>
                Carrier (optional)
                <input value={carrier} onChange={(e) => setCarrier(e.target.value)} placeholder="e.g. DHL, Bluedart" />
              </label>
              <button className="bnx-admin-btn" type="submit" disabled={shipBusy}>
                {shipBusy ? 'Sending…' : isShipped ? 'Update tracking & re-email' : 'Mark shipped & email tracking ID'}
              </button>
              {shipMessage && <div style={{ fontSize: '13px', opacity: 0.75 }}>{shipMessage}</div>}
            </form>
          </div>
        </div>
      </div>
      {confirmDialog}
    </div>
  )
}
