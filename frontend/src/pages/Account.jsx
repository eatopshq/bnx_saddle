import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Header, Footer, Button } from '../components/index.js'
import { contact } from '../data/copy.js'
import { lookupOrders, myOrders } from '../lib/api.js'
import './Contact.css'

export default function Account() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [saved] = useState(() => myOrders())

  useEffect(() => {
    document.title = 'Your account | Balius & Xanthus Saddlery'
  }, [])

  async function handleSubmit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await lookupOrders(email.trim())
      setSent(true)
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="bnx-page">
      <Header />
      <section className="bnx-contact container">
        <div className="bnx-contact__eyebrow">Account</div>
        <h1 className="bnx-contact__title">Find your orders.</h1>
        <p className="bnx-contact__lead">
          There&rsquo;s no password to remember. Enter the email you ordered with and we&rsquo;ll send you a private link to each order page,
          where you can follow progress and message the workshop.
        </p>

        <div className="bnx-contact__grid">
          <div className="bnx-contact__card">
            {sent ? (
              <div className="bnx-contact__confirm" role="status">
                <div className="bnx-contact__tick" aria-hidden="true">✓</div>
                <h2>Check your inbox</h2>
                <p>
                  If there are orders under <strong>{email}</strong>, the links are on their way. It can take a minute — check spam too.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="bnx-contact__form">
                <h2 className="bnx-contact__form-title">Email me my order links</h2>
                <label>
                  <span>Email</span>
                  <input type="email" required autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
                </label>
                {error && <div className="bnx-contact__error" role="alert">{error}</div>}
                <Button type="submit" disabled={busy}>
                  {busy ? 'Sending…' : 'Send my links'}
                </Button>
              </form>
            )}
          </div>

          <aside className="bnx-contact__info">
            {saved.length > 0 && (
              <div className="bnx-contact__block">
                <div className="bnx-contact__info-label">Orders on this device</div>
                {saved.map((o) => (
                  <div key={o.trackPath}>
                    <Link to={o.trackPath}>{o.label}</Link>
                    <span style={{ opacity: 0.6 }}> · {new Date(o.at).toLocaleDateString()}</span>
                  </div>
                ))}
              </div>
            )}
            <div className="bnx-contact__block">
              <div className="bnx-contact__info-label">Shopping</div>
              <div><Link to="/cart">View your cart</Link></div>
              <div><Link to="/saddles">Browse saddles</Link></div>
            </div>
            <div className="bnx-contact__block">
              <div className="bnx-contact__info-label">Need a hand?</div>
              <div><Link to="/contact">Contact the workshop</Link></div>
              <div><a href={contact.whatsapp} target="_blank" rel="noreferrer">Chat on WhatsApp</a></div>
            </div>
          </aside>
        </div>
      </section>
      <Footer />
    </div>
  )
}
