import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Header, Footer, Button } from '../components/index.js'
import { faqs, policies } from '../data/copy.js'
import { submitProductRegistration, submitTestimonial } from '../lib/api.js'
import './Policies.css'

const NAV = [
  { id: 'faq', label: 'FAQ' },
  { id: 'shipping', label: 'Shipping & Returns' },
  { id: 'registration', label: 'Product Registration' },
  { id: 'testimonial', label: 'Share a Testimonial' },
  { id: 'privacy', label: 'Privacy Policy' },
  { id: 'terms', label: 'Terms of Service' },
]

function RegistrationForm() {
  const [form, setForm] = useState({ sku: '', email: '' })
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    try {
      await submitProductRegistration(form)
      setSubmitted(true)
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.')
    }
  }

  if (submitted) {
    return <div className="bnx-policies__confirm">Registered — thanks for confirming.</div>
  }

  return (
    <form onSubmit={handleSubmit} className="bnx-policies__form">
      <input
        type="text"
        required
        placeholder="SKU (e.g. BXBR 4076)"
        value={form.sku}
        onChange={(e) => setForm((f) => ({ ...f, sku: e.target.value }))}
      />
      <input
        type="email"
        required
        placeholder="Email"
        value={form.email}
        onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
      />
      {error && <div className="bnx-policies__error">{error}</div>}
      <Button type="submit">Register</Button>
    </form>
  )
}

function TestimonialForm() {
  const [form, setForm] = useState({ name: '', quote: '', company: '' })
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    try {
      await submitTestimonial(form)
      setSubmitted(true)
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.')
    }
  }

  if (submitted) {
    return <div className="bnx-policies__confirm">Thanks — we read every one, and we’ll publish it once we’ve checked it.</div>
  }

  return (
    <form onSubmit={handleSubmit} className="bnx-policies__form">
      <input
        type="text"
        required
        maxLength={80}
        placeholder="Name & location"
        value={form.name}
        onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
      />
      <input
        type="text"
        name="company"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        style={{ position: 'absolute', left: '-9999px', width: 1, height: 1, opacity: 0 }}
        value={form.company}
        onChange={(e) => setForm((f) => ({ ...f, company: e.target.value }))}
      />
      <textarea
        required
        minLength={5}
        maxLength={1500}
        placeholder="Your saddle, and your experience"
        rows="4"
        value={form.quote}
        onChange={(e) => setForm((f) => ({ ...f, quote: e.target.value }))}
      />
      {error && <div className="bnx-policies__error">{error}</div>}
      <Button type="submit">Submit</Button>
    </form>
  )
}

export default function Policies() {
  const location = useLocation()
  const [openFaq, setOpenFaq] = useState(-1)

  useEffect(() => {
    if (!location.hash) return
    const el = document.getElementById(location.hash.slice(1))
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [location.hash])

  return (
    <div className="bnx-page">
      <Header />

      <section className="bnx-policies container">
        <aside className="bnx-policies__nav">
          {NAV.map((item) => (
            <a key={item.id} href={`#${item.id}`}>{item.label}</a>
          ))}
        </aside>

        <main className="bnx-policies__main">
          <section id="faq" className="bnx-policies__section">
            <h2>FAQ</h2>
            <div className="bnx-policies__faq-list">
              {faqs.map((f, i) => (
                <div className="bnx-policies__faq-item" key={f.q}>
                  <button
                    className="bnx-policies__faq-question"
                    onClick={() => setOpenFaq((cur) => (cur === i ? -1 : i))}
                    aria-expanded={openFaq === i}
                  >
                    <span>{f.q}</span>
                    <span className="bnx-policies__faq-icon">{openFaq === i ? '−' : '+'}</span>
                  </button>
                  {openFaq === i && <p className="bnx-policies__faq-answer">{f.a}</p>}
                </div>
              ))}
            </div>
          </section>

          <section id="shipping" className="bnx-policies__section">
            <h2>Shipping &amp; Returns</h2>
            <p>{policies.shipping}</p>
          </section>

          <section id="registration" className="bnx-policies__section">
            <h2>Product Registration</h2>
            <p className="bnx-policies__hint">Register your saddle to activate the 5-year tree warranty.</p>
            <RegistrationForm />
          </section>

          <section id="testimonial" className="bnx-policies__section">
            <h2>Share a Testimonial</h2>
            <TestimonialForm />
          </section>

          <section id="privacy" className="bnx-policies__section">
            <h2>Privacy Policy</h2>
            <p>{policies.privacy}</p>
          </section>

          <section id="terms" className="bnx-policies__section">
            <h2>Terms of Service</h2>
            <p>{policies.terms}</p>
          </section>
        </main>
      </section>

      <Footer />
    </div>
  )
}
