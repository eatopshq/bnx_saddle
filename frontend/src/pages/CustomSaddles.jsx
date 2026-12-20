import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Header, Footer, BuckstitchDivider, ImageSlot, Button, Reveal } from '../components/index.js'
import { submitCustomOrder, fetchBuilderConfig } from '../lib/api.js'
import { orderingSteps, ourStory } from '../data/copy.js'
import './Home.css'
import './CustomSaddles.css'

const STEPS = [
  {
    n: 1,
    title: 'Pick a base discipline',
    copy: 'Barrel, lightweight, ranch, roper, trail, or a Spectrum signature build — we start from the tree that fits how you ride.',
  },
  {
    n: 2,
    title: 'Choose leather & buckstitch color',
    copy: 'Roughout or smooth, in your color — buckstitched by hand, teal or otherwise.',
  },
  {
    n: 3,
    title: 'Seat, gullet, bar angle & tooling',
    copy: '10"–17" seats in ½" steps, semi or full quarter horse bars, floral or freehand tooling.',
  },
  {
    n: 4,
    title: 'Personalize it',
    copy: 'Custom lettering, conchos, and stirrups — make it unmistakably yours.',
  },
  {
    n: 5,
    title: 'Submit your brief',
    copy: 'We confirm within two business days and send the first build-journal photo before we’re done. Custom builds run 28–31 days.',
  },
]

const DISCIPLINES = ['Barrel', 'Lightweight', 'Ranch', 'Roper', 'Trail', 'Spectrum']

export default function CustomSaddles() {
  const [styles, setStyles] = useState([])
  const [stylesFailed, setStylesFailed] = useState(false)
  useEffect(() => {
    fetchBuilderConfig()
      .then((c) => setStyles(c.styles))
      .catch(() => setStylesFailed(true))
  }, [])

  const [form, setForm] = useState({ name: '', email: '', discipline: DISCIPLINES[0], brief: '' })
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleChange = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    setError('')
    try {
      await submitCustomOrder({
        discipline: form.discipline.toLowerCase(),
        name: form.name,
        email: form.email,
        brief: form.brief,
      })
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

      <section className="bnx-custom-hero">
        <div className="bnx-custom-hero__eyebrow">Custom Saddles</div>
        <h1 className="bnx-custom-hero__title">You dream it. We build it.</h1>
        <p className="bnx-custom-hero__copy">
          Every seat, gullet, and stitch made to your horse — and yours to watch, one workshop photo at a time.
        </p>
        <div className="bnx-custom-hero__cta">
          <Button to="/build">Build your barrel saddle &rarr;</Button>
        </div>
      </section>

      <BuckstitchDivider background="var(--leather-espresso)" />

      <Reveal as="section" className="section bnx-own-tree">
        <div className="bnx-story__eyebrow">Our Trees</div>
        <h2 className="bnx-own-tree__title">{ourStory.section2.customHeading}</h2>
        <p className="bnx-own-tree__body">{ourStory.section2.body}</p>
      </Reveal>

      <Reveal as="section" className="section bnx-how-it-works">
        <div className="bnx-how-it-works__header">
          <div className="bnx-story__eyebrow">{orderingSteps.eyebrow}</div>
          <h2 className="bnx-how-it-works__title">{orderingSteps.title}</h2>
        </div>
        <div className="bnx-how-it-works__steps">
          {orderingSteps.steps.map((s) => (
            <div className="bnx-how-it-works__step" key={s.n}>
              <div className="bnx-how-it-works__step-n">{s.n}</div>
              <h3>{s.title}</h3>
              <p>{s.body}</p>
            </div>
          ))}
        </div>
        <div className="bnx-how-it-works__actions">
          <Button href={orderingSteps.ctaSecondary.href} variant="link">{orderingSteps.ctaSecondary.label}</Button>
        </div>
      </Reveal>

      <Reveal as="section" className="section bnx-custom-shapes">
        <div className="bnx-how-it-works__header">
          <div className="bnx-story__eyebrow">Step one</div>
          <h2 className="bnx-how-it-works__title">Pick a base saddle shape</h2>
          <p className="bnx-custom-shapes__lede">
            Short round, classic round, square, diamond or lightweight — choose the skirt you like, then shape every detail.
          </p>
        </div>
        {stylesFailed && (
          <div className="bnx-custom-shapes__fallback">
            <Button to="/build">Open the saddle builder &rarr;</Button>
          </div>
        )}
        <div className="bnx-custom-shapes__grid">
          {styles.map((st) => (
            <Link key={st.id} to={`/build/${st.id}`} className="bnx-custom-shapes__card">
              <div className="bnx-custom-shapes__photo">
                <img src={st.image} alt={`${st.name} barrel saddle`} loading="lazy" />
              </div>
              <div className="bnx-custom-shapes__name">{st.name}</div>
              <div className="bnx-custom-shapes__meta">From ${st.basePrice} · Build it &rarr;</div>
            </Link>
          ))}
        </div>
      </Reveal>

      <section className="section bnx-custom-steps">
        <div className="bnx-custom-steps__list">
          {STEPS.map((step) => (
            <div className="bnx-custom-steps__item" key={step.n}>
              <div className="bnx-custom-steps__number">{step.n}</div>
              <div>
                <h3 className="bnx-custom-steps__title">{step.title}</h3>
                <p className="bnx-custom-steps__copy">{step.copy}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="bnx-custom-photo container">
        <div className="bnx-custom-photo__frame">
          <ImageSlot id="custom-workshop" label="Saddle on the bench, mid-build" shape="rect" />
        </div>
      </section>

      <section className="bnx-custom-form-section">
        <h2 className="bnx-custom-form-section__title">Start your custom order</h2>
        <p className="bnx-custom-form-section__hint">
          Tell us about your horse and your ride — we&rsquo;ll follow up with a build sheet.
        </p>

        {submitted ? (
          <div className="bnx-custom-form-section__confirm">
            Thanks — we&rsquo;ll be in touch within two business days.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="bnx-custom-form">
            <input
              type="text"
              required
              placeholder="Full name"
              value={form.name}
              onChange={handleChange('name')}
            />
            <input
              type="email"
              required
              placeholder="Email"
              value={form.email}
              onChange={handleChange('email')}
            />
            <select value={form.discipline} onChange={handleChange('discipline')} aria-label="Discipline">
              {DISCIPLINES.map((d) => (
                <option key={d} value={d}>{`Discipline — ${d}`}</option>
              ))}
            </select>
            <textarea
              placeholder="Tell us about your horse, seat size, and any personalization"
              rows="4"
              value={form.brief}
              onChange={handleChange('brief')}
            />
            {error && <div className="bnx-custom-form__error">{error}</div>}
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Submitting…' : 'Submit brief'}
            </Button>
          </form>
        )}
      </section>

      <Footer />
    </div>
  )
}
