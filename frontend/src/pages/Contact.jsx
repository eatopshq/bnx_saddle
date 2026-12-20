import { useState } from 'react'
import { Header, Footer, Button } from '../components/index.js'
import { contact } from '../data/copy.js'
import { submitContact } from '../lib/api.js'
import './Contact.css'

export default function Contact() {
  const [form, setForm] = useState({ name: '', email: '', message: '' })
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleChange = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    setError('')
    try {
      await submitContact(form)
      setSubmitted(true)
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="bnx-page">
      <Header />

      <section className="bnx-contact container">
        <div className="bnx-contact__eyebrow">Contact</div>
        <h1 className="bnx-contact__title">A real person answers.</h1>

        <p className="bnx-contact__lead">
          Questions about fit, a custom build or an order? Send a note — the workshop replies within one business day.
        </p>

        <div className="bnx-contact__grid">
          <div className="bnx-contact__card">
            {submitted ? (
              <div className="bnx-contact__confirm" role="status">
                <div className="bnx-contact__tick" aria-hidden="true">✓</div>
                <h2>Message sent</h2>
                <p>Thanks, {form.name.split(' ')[0] || 'friend'} — we typically reply within one business day.</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="bnx-contact__form">
                <h2 className="bnx-contact__form-title">Send us a message</h2>
                <label>
                  <span>Full name</span>
                  <input type="text" required autoComplete="name" placeholder="Your name" value={form.name} onChange={handleChange('name')} />
                </label>
                <label>
                  <span>Email</span>
                  <input type="email" required autoComplete="email" placeholder="you@example.com" value={form.email} onChange={handleChange('email')} />
                </label>
                <label>
                  <span>How can we help?</span>
                  <textarea
                    required
                    placeholder="Tell us about your horse, discipline or question…"
                    rows="6"
                    value={form.message}
                    onChange={handleChange('message')}
                  />
                </label>
                {error && <div className="bnx-contact__error" role="alert">{error}</div>}
                <Button type="submit" disabled={submitting}>
                  {submitting ? 'Sending…' : 'Send message'}
                </Button>
              </form>
            )}
          </div>

          <aside className="bnx-contact__info">
            <div className="bnx-contact__block">
              <div className="bnx-contact__info-label">Workshop</div>
              {contact.address.map((line) => <div key={line}>{line}</div>)}
            </div>
            <div className="bnx-contact__block">
              <div className="bnx-contact__info-label">Reach us</div>
              <div>{contact.phone}</div>
              <div>{contact.email}</div>
            </div>
            <div className="bnx-contact__block">
              <div className="bnx-contact__info-label">Hours</div>
              <div>{contact.hours}</div>
              <div>{contact.languages}</div>
            </div>
            <div className="bnx-contact__block">
              <div className="bnx-contact__info-label">Follow</div>
              <div>
                <a href={contact.instagram} target="_blank" rel="noreferrer">Instagram</a>
                {' · '}
                <a href={contact.facebook} target="_blank" rel="noreferrer">Facebook</a>
              </div>
            </div>
          </aside>
        </div>
      </section>

      <Footer />
    </div>
  )
}
