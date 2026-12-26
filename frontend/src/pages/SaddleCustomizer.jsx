import { useEffect, useMemo, useState } from 'react'
import { useParams, Link, Navigate } from 'react-router-dom'
import PhotoPicker from '../components/PhotoPicker.jsx'
import { Header, Footer, ImageSlot, Button } from '../components/index.js'
import { useProducts } from '../lib/useProducts.js'
import { rememberOrder, submitCustomOrder } from '../lib/api.js'
import { formatMoney, totalPrice, priceBreakdown, optionPriceLabel } from '../lib/pricing.js'
import './SaddleCustomizer.css'

const skuToSlug = (sku) => sku.replace(/\s+/g, '-')

export default function SaddleCustomizer() {
  const { sku: skuParam } = useParams()
  const { products } = useProducts()
  const product = useMemo(() => products?.find((p) => skuToSlug(p.sku) === skuParam), [products, skuParam])

  const steps = useMemo(() => (product ? Object.entries(product.variants) : []), [product])
  const totalSteps = steps.length + 1 // + review/contact step

  const [stepIndex, setStepIndex] = useState(0)
  const [selections, setSelections] = useState({})
  const [photos, setPhotos] = useState([])
  const [contact, setContact] = useState({ name: '', email: '', phone: '', address: '', postalCode: '', payment: 'paypal', note: '' })
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [trackPath, setTrackPath] = useState('')
  const [orderNumber, setOrderNumber] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (product) {
      setSelections(product.defaultVariants || {})
      setStepIndex(0)
    }
  }, [product])

  // Each new step starts at the top of the page.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [stepIndex])

  if (!products) {
    return (
      <div className="bnx-page">
        <Header />
        <div style={{ padding: '96px 20px', textAlign: 'center', opacity: 0.6 }}>Loading…</div>
        <Footer />
      </div>
    )
  }

  if (!product || product.type !== 'saddle') {
    return <Navigate to="/saddles" replace />
  }

  const isReviewStep = stepIndex === steps.length
  const current = !isReviewStep ? steps[stepIndex] : null
  const total = totalPrice(product, selections)
  const addOns = priceBreakdown(product, selections)

  function choose(field, option) {
    setSelections((s) => ({ ...s, [field]: option }))
  }

  function goNext() {
    setStepIndex((i) => Math.min(i + 1, steps.length))
  }
  function goBack() {
    setStepIndex((i) => Math.max(i - 1, 0))
  }
  function startOver() {
    setSelections(product.defaultVariants)
    setStepIndex(0)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setSubmitting(true)
    setError('')
    const configLines = steps.map(([field]) => `${field}: ${selections[field]}`).join('\n')
    const brief = [
      contact.note.trim(),
      `Configuration (${product.sku} — ${product.name}):`,
      configLines,
    ]
      .filter(Boolean)
      .join('\n\n')
    try {
      const created = await submitCustomOrder({
        name: contact.name,
        email: contact.email,
        phone: contact.phone.trim(),
        address: contact.address.trim(),
        postalCode: contact.postalCode.trim(),
        paymentMethod: contact.payment,
        images: photos.map((p) => ({ section: 'order', data: p.url })),
        discipline: product.discipline,
        sku: product.sku,
        brief,
        selections,
      })
      setTrackPath(created?.order?.trackPath || '')
      setOrderNumber(created?.order?.orderNumber || '')
      if (created?.order?.trackPath) rememberOrder(created.order.trackPath, product.name)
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

      <nav className="bnx-breadcrumb" aria-label="Breadcrumb">
        <Link to="/">Home</Link> / <Link to={`/product/${skuToSlug(product.sku)}`}>{product.sku}</Link> / Customize
      </nav>

      <section className="bnx-customizer">
        <div className="bnx-customizer__grid container">
          <aside className="bnx-customizer__sidebar">
            <div className="bnx-customizer__product">
              <ImageSlot
                id={`customizer-${product.sku}`}
                label={product.photoLabel}
                src={product.photoSrc}
                shape="rect"
              />
              <div className="bnx-customizer__product-name">{product.name}</div>
              <div className="bnx-customizer__product-meta">
                {product.sku} · base {formatMoney(product.price)}
              </div>
            </div>

            <div className="bnx-customizer__total">
              <span>Your total</span>
              <strong>{formatMoney(total)}</strong>
              {addOns.length > 0 && (
                <ul>
                  {addOns.map((a) => (
                    <li key={a.field}>
                      <span>{a.field}</span>
                      <span>+{formatMoney(a.price)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="bnx-customizer__progress">
              Step {Math.min(stepIndex + 1, totalSteps)} of {totalSteps}
            </div>

            <div className="bnx-customizer__selections">
              {steps.slice(0, stepIndex).map(([field]) => (
                <div className="bnx-customizer__selection" key={field}>
                  <span>{field}</span>
                  <strong>{selections[field]}</strong>
                </div>
              ))}
              {steps.slice(0, stepIndex).length === 0 && (
                <div className="bnx-customizer__selection-empty">Your choices will appear here as you go.</div>
              )}
            </div>

            {stepIndex > 0 && (
              <button className="bnx-customizer__reset" onClick={startOver} type="button">
                Start over
              </button>
            )}
          </aside>

          <div className="bnx-customizer__main">
            {!isReviewStep && current && (
              <div className="bnx-customizer__question">
                <div className="bnx-customizer__eyebrow">
                  Step {stepIndex + 1} of {totalSteps}
                </div>
                <h1 className="bnx-customizer__heading">What {current[0].toLowerCase()} would you like?</h1>

                <div className="bnx-customizer__options">
                  {current[1].map((option) => (
                    <button
                      key={option}
                      type="button"
                      className={`bnx-customizer__option ${selections[current[0]] === option ? 'is-selected' : ''}`}
                      onClick={() => choose(current[0], option)}
                    >
                      {option}
                      {optionPriceLabel(product, current[0], option) && (
                        <span className="bnx-customizer__option-price">
                          {optionPriceLabel(product, current[0], option)}
                        </span>
                      )}
                    </button>
                  ))}
                </div>

                <div className="bnx-customizer__nav">
                  {stepIndex > 0 && (
                    <Button variant="dark" onClick={goBack} type="button">
                      &larr; Back
                    </Button>
                  )}
                  <Button variant="brass" onClick={goNext} type="button">
                    Next &rarr;
                  </Button>
                </div>
              </div>
            )}

            {isReviewStep && (
              <div className="bnx-customizer__question">
                <div className="bnx-customizer__eyebrow">Final step</div>
                <h1 className="bnx-customizer__heading">Review your build</h1>

                {submitted ? (
                  <div className="bnx-customizer__confirm">
                    {orderNumber && <strong style={{ display: 'block', marginBottom: 6 }}>Order {orderNumber}</strong>}
                    Thanks — your build brief for the {product.name} is in. We confirm within two business days and
                    email you as your saddle moves through each stage of the build.
                    {trackPath && (
                      <div style={{ marginTop: 16 }}>
                        <Button to={trackPath} variant="brass">Track your order</Button>
                      </div>
                    )}
                  </div>
                ) : (
                  <>
                    <div className="bnx-customizer__review-list">
                      {steps.map(([field]) => (
                        <div className="bnx-customizer__selection" key={field}>
                          <span>{field}</span>
                          <strong>{selections[field]}</strong>
                        </div>
                      ))}
                      <div className="bnx-customizer__selection bnx-customizer__selection--total">
                        <span>Base price</span>
                        <strong>{formatMoney(product.price)}</strong>
                      </div>
                      {addOns.map((a) => (
                        <div className="bnx-customizer__selection" key={`addon-${a.field}`}>
                          <span>{a.option}</span>
                          <strong>+{formatMoney(a.price)}</strong>
                        </div>
                      ))}
                      <div className="bnx-customizer__selection bnx-customizer__selection--total">
                        <span>Estimated total</span>
                        <strong>{formatMoney(total)}</strong>
                      </div>
                    </div>

                    <form className="bnx-customizer__form" onSubmit={handleSubmit}>
                      <input
                        type="text"
                        required
                        placeholder="Full name"
                        value={contact.name}
                        onChange={(e) => setContact((c) => ({ ...c, name: e.target.value }))}
                      />
                      <input
                        type="email"
                        required
                        placeholder="Email"
                        value={contact.email}
                        onChange={(e) => setContact((c) => ({ ...c, email: e.target.value }))}
                      />
                      <input
                        type="tel"
                        required
                        pattern="[0-9+()\-\s.]{7,}"
                        title="Enter a valid phone number (at least 7 digits)"
                        autoComplete="tel"
                        placeholder="Phone / WhatsApp"
                        value={contact.phone}
                        onChange={(e) => setContact((c) => ({ ...c, phone: e.target.value }))}
                      />
                      <input
                        type="text"
                        required
                        minLength={8}
                        autoComplete="street-address"
                        placeholder="Full shipping address (street, city, country)"
                        value={contact.address}
                        onChange={(e) => setContact((c) => ({ ...c, address: e.target.value }))}
                      />

                      <input className="bnx-field" type="text" required minLength={3} maxLength={12} autoComplete="postal-code" placeholder="ZIP / Postal code" value={contact.postalCode} onChange={(e) => setContact((c) => ({ ...c, postalCode: e.target.value }))} />                  <fieldset className="bnx-pay">
                    <legend>Payment method</legend>
                    {[['paypal', 'PayPal', 'Pay in USD with PayPal or a card.'], ['razorpay', 'Razorpay', 'Cards, UPI and net banking.']].map(([id, label, hint]) => (
                      <label key={id} className={`bnx-pay__opt ${contact.payment === id ? 'is-selected' : ''}`}>
                        <input type="radio" name="payment" value={id} checked={contact.payment === id} onChange={() => setContact((c) => ({ ...c, payment: id }))} />
                        <span><b>{label}</b><small>{hint}</small></span>
                      </label>
                    ))}
                    <p className="bnx-pay__note">You won&rsquo;t be charged now. We&rsquo;ll send a secure payment link after confirming your order.</p>
                  </fieldset>
                      <textarea
                        rows="3"
                        placeholder="Anything else about your horse or your ride? (optional)"
                        value={contact.note}
                        onChange={(e) => setContact((c) => ({ ...c, note: e.target.value }))}
                      />
                      <PhotoPicker photos={photos} onChange={setPhotos} label="Add reference photos (optional)" />
                      {error && <div className="bnx-customizer__error">{error}</div>}

                      <div className="bnx-customizer__nav">
                        <Button variant="dark" onClick={goBack} type="button">
                          &larr; Back
                        </Button>
                        <Button variant="brass" type="submit" disabled={submitting}>
                          {submitting ? 'Submitting…' : 'Submit custom order'}
                        </Button>
                      </div>
                    </form>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  )
}
