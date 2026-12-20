import { useCallback, useEffect, useRef, useState } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { Header, Footer, Button } from '../components/index.js'
import { fetchTrack, sendTrackMessage } from '../lib/api.js'
import { formatMoney } from '../lib/pricing.js'
import { contact } from '../data/copy.js'
import './OrderTrack.css'

const POLL_MS = 15000
const fmtDate = (iso) => new Date(iso).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
const fmtDateTime = (iso) =>
  new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })

export default function OrderTrack() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const token = params.get('t') || ''

  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const [sendError, setSendError] = useState('')
  const threadRef = useRef(null)
  const lastCount = useRef(0)

  const load = useCallback(() => {
    return fetchTrack(id, token)
      .then((d) => {
        setData(d)
        setError('')
      })
      .catch((e) => setError(e.message || 'Could not load your order.'))
  }, [id, token])

  useEffect(() => {
    load()
    // Messages feel live: refresh while the tab is open and visible.
    const t = setInterval(() => {
      if (!document.hidden) load()
    }, POLL_MS)
    return () => clearInterval(t)
  }, [load])

  useEffect(() => {
    document.title = 'Your order | Balius & Xanthus Saddlery'
  }, [])

  useEffect(() => {
    const n = data?.messages?.length || 0
    if (n > lastCount.current && threadRef.current) threadRef.current.scrollTop = threadRef.current.scrollHeight
    lastCount.current = n
  }, [data])

  async function handleSend(e) {
    e.preventDefault()
    const body = draft.trim()
    if (!body || sending) return
    setSending(true)
    setSendError('')
    try {
      await sendTrackMessage(id, token, body)
      setDraft('')
      await load()
    } catch (err) {
      setSendError(err.message || 'Could not send your message.')
    } finally {
      setSending(false)
    }
  }

  if (error && !data) {
    return (
      <div className="bnx-page">
        <Header />
        <section className="bnx-track bnx-track--empty container">
          <h1>We couldn’t open that order</h1>
          <p>{error}</p>
          <p>
            Need a hand? Email <a href={`mailto:${contact.email}`}>{contact.email}</a> or message us on WhatsApp.
          </p>
          <Button to="/">Back home</Button>
        </section>
        <Footer />
      </div>
    )
  }

  if (!data) {
    return (
      <div className="bnx-page">
        <Header />
        <div className="bnx-track bnx-track--empty">Loading your order…</div>
        <Footer />
      </div>
    )
  }

  const { order, stages, events, messages } = data
  const currentIndex = Math.max(0, stages.findIndex((s) => s.key === order.status))
  const latestByStage = Object.fromEntries(events.map((e) => [e.stage, e]))

  return (
    <div className="bnx-page">
      <Header />
      <section className="bnx-track container">
        <div className="bnx-track__eyebrow">Order {order.ref}</div>
        <h1 className="bnx-track__title">Hi {order.customerName.split(' ')[0]}, here’s your saddle.</h1>

        <div className="bnx-track__summary">
          <div>
            <span>Now</span>
            <strong>{order.statusLabel}</strong>
          </div>
          <div>
            <span>Placed</span>
            <strong>{fmtDate(order.placedAt)}</strong>
          </div>
          {order.expectedShipDate && (
            <div>
              <span>Expected to ship</span>
              <strong>{fmtDate(order.expectedShipDate)}</strong>
            </div>
          )}
          {order.amount != null && (
            <div>
              <span>Order amount</span>
              <strong>{formatMoney(order.amount)}</strong>
            </div>
          )}
          {order.trackingId && (
            <div>
              <span>Tracking{order.carrier ? ` (${order.carrier})` : ''}</span>
              <strong>{order.trackingId}</strong>
            </div>
          )}
        </div>

        <ol className="bnx-track__stages" aria-label="Build progress">
          {stages.map((s, i) => {
            const ev = latestByStage[s.key]
            return (
              <li key={s.key} className={i < currentIndex ? 'is-done' : i === currentIndex ? 'is-current' : ''}>
                <span className="bnx-track__dot" aria-hidden="true">{i < currentIndex ? '✓' : i + 1}</span>
                <div>
                  <div className="bnx-track__stage-name">{s.label}</div>
                  {ev && (
                    <div className="bnx-track__stage-meta">
                      {fmtDate(ev.at)}
                      {ev.note ? ` — ${ev.note}` : ''}
                    </div>
                  )}
                  {ev?.photoUrl && (
                    <a href={ev.photoUrl} target="_blank" rel="noreferrer noopener">
                      <img src={ev.photoUrl} alt={`${s.label} photo`} loading="lazy" />
                    </a>
                  )}
                </div>
              </li>
            )
          })}
        </ol>

        <div className="bnx-track__chat">
          <h2>Request a change or ask a question</h2>
          {data.messagingAvailable ? (
            <>
              <div className="bnx-track__thread" ref={threadRef} aria-live="polite">
                {messages.length === 0 && <p className="bnx-track__none">No messages yet — want to change the leather, seat size or anything else? Tell us here and we will confirm before we cut.</p>}
                {messages.map((m) => (
                  <div key={m.id} className={`bnx-track__msg bnx-track__msg--${m.sender}`}>
                    <div className="bnx-track__msg-body">{m.body}</div>
                    <div className="bnx-track__msg-meta">
                      {m.sender === 'admin' ? 'BnX Workshop' : 'You'} · {fmtDateTime(m.created_at)}
                    </div>
                  </div>
                ))}
              </div>
              <form onSubmit={handleSend} className="bnx-track__form">
                <textarea
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  rows="3"
                  maxLength={2000}
                  placeholder="e.g. Please change the seat size to 14.5″…"
                  aria-label="Message to the workshop"
                />
                {sendError && <div className="bnx-track__error">{sendError}</div>}
                <Button type="submit" disabled={sending || !draft.trim()}>
                  {sending ? 'Sending…' : 'Send message'}
                </Button>
              </form>
            </>
          ) : (
            <p className="bnx-track__none">
              Messaging isn’t switched on yet — please email <a href={`mailto:${contact.email}`}>{contact.email}</a>.
            </p>
          )}
        </div>
      </section>
      <Footer />
    </div>
  )
}
