import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Header, Footer, Button } from '../components/index.js'
import PhotoPicker from '../components/PhotoPicker.jsx'
import SaddlePreview from '../components/SaddlePreview.jsx'
import { fetchBuilderConfig, rememberOrder, submitCustomOrder } from '../lib/api.js'
import { formatMoney } from '../lib/pricing.js'
import './SaddleBuilder.css'

const STORAGE_KEY = 'bnx-builder-v1'

const REFERENCE_PHOTOS = {
  'Light Brown': 'build-01',
  'Chocolate Brown': 'build-07',
  Black: 'build-02',
  Grey: 'build-04',
  'Black Suede': 'build-02',
  'Brown Suede': 'build-07',
  'Grey Suede': 'build-04',
}

const SKIRT_BY_OPTION = {
  'Short round cut skirt': 'short-round',
  'Classic round skirt': 'classic-round',
  'Square skirt': 'square',
  'Diamond skirt': 'diamond',
}

const optionsFor = (step, styleId) => step.optionsByStyle?.[styleId] || step.options || []

function visibleSteps(config, styleId, selections) {
  return config.steps.filter((s) => {
    if (s.only && !s.only.includes(styleId)) return false
    if (s.except && s.except.includes(styleId)) return false
    if (s.showWhen && selections[s.showWhen.id] !== s.showWhen.equals) return false
    return true
  })
}

function withDefaults(config, styleId, selections) {
  const next = {}
  for (const step of visibleSteps(config, styleId, { ...selections, seatStyle: selections.seatStyle || 'Padded Suede Seat' })) {
    const current = selections[step.id]
    if (step.input === 'text' || step.input === 'textarea') {
      if (current) next[step.id] = current
      continue
    }
    const valid = optionsFor(step, styleId).some((o) => o.value === current)
    if (valid) next[step.id] = current
    else if (step.default) next[step.id] = step.default
  }
  return next
}

function loadSaved() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {}
  } catch {
    return {}
  }
}

function StyleChooser({ config }) {
  return (
    <section className="bnx-builder-pick container">
      <div className="bnx-builder__eyebrow">Custom barrel saddles</div>
      <h1 className="bnx-builder-pick__title">Build your saddle</h1>
      <p className="bnx-builder-pick__lede">
        Start with a skirt style, then shape every detail — fit, leather, buckstitch, seat and tack — with the price updating as you go.
        Custom builds take {config.leadTime}.
      </p>
      <div className="bnx-builder-pick__grid">
        {config.styles.map((s) => (
          <Link key={s.id} to={`/build/${s.id}`} className="bnx-style-card">
            <div className="bnx-style-card__photo">
              <img src={s.image} alt={`${s.name} barrel saddle`} loading="lazy" />
            </div>
            <div className="bnx-style-card__body">
              <h2>{s.name}</h2>
              <p>{s.blurb}</p>
              <div className="bnx-style-card__foot">
                <span>From {formatMoney(s.basePrice)}</span>
                <span className="bnx-style-card__go">Start building &rarr;</span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </section>
  )
}

function Swatch({ option, selected, onPick }) {
  const none = option.swatch === null
  return (
    <button
      type="button"
      className={`bnx-swatch ${selected ? 'is-selected' : ''}`}
      aria-pressed={selected}
      onClick={onPick}
    >
      <span className={`bnx-swatch__dot ${none ? 'is-none' : ''}`} style={none ? undefined : { background: option.swatch }} />
      <span className="bnx-swatch__label">{option.value.replace(/ Suede$/, '')}</span>
    </button>
  )
}

function StepBlock({ step, styleId, value, onChange, photos, onPhotos }) {
  const options = optionsFor(step, styleId)
  return (
    <div className="bnx-qstep">
      <div className="bnx-qstep__head">
        <h3>
          {step.question}
          {!step.required && <span className="bnx-qstep__optional">Optional</span>}
        </h3>
        {step.help && <p>{step.help}</p>}
      </div>

      {step.input === 'chips' && (
        <div className="bnx-chips" role="group" aria-label={step.label}>
          {options.map((o) => (
            <button
              key={o.value}
              type="button"
              className={`bnx-chip ${value === o.value ? 'is-selected' : ''}`}
              aria-pressed={value === o.value}
              onClick={() => onChange(o.value)}
            >
              {o.value}
              {o.price ? <small className="bnx-chip__price"> +{formatMoney(o.price)}</small> : null}
            </button>
          ))}
        </div>
      )}

      {step.input === 'cards' && (
        <div className="bnx-optcards" role="group" aria-label={step.label}>
          {options.map((o) => (
            <button
              key={o.value}
              type="button"
              className={`bnx-optcard ${value === o.value ? 'is-selected' : ''}`}
              aria-pressed={value === o.value}
              onClick={() => onChange(o.value)}
            >
              <span className="bnx-optcard__top">
                <span className="bnx-optcard__title">{o.title || o.value}</span>
                {o.badge && <span className="bnx-optcard__badge">{o.badge}</span>}
              </span>
              {o.desc && <span className="bnx-optcard__desc">{o.desc}</span>}
              <span className="bnx-optcard__price">
                {o.price ? `+${formatMoney(o.price)}` : o.standard ? 'Standard' : 'Included'}
              </span>
            </button>
          ))}
        </div>
      )}

      {step.input === 'swatches' && (
        <div className="bnx-swatches" role="group" aria-label={step.label}>
          {options.map((o) => (
            <Swatch key={o.value} option={o} selected={value === o.value} onPick={() => onChange(o.value)} />
          ))}
        </div>
      )}

      {step.input === 'text' && (
        <input
          className="bnx-field"
          type="text"
          maxLength={step.maxLength}
          placeholder={step.placeholder}
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          aria-label={step.label}
        />
      )}

      {step.input === 'textarea' && (
        <textarea
          className="bnx-field"
          rows="4"
          maxLength={step.maxLength}
          placeholder={step.placeholder}
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          aria-label={step.label}
        />
      )}

      {step.photos && (
        <PhotoPicker photos={photos || []} onChange={onPhotos} label={step.photos === 'tooling' ? 'Add tooling reference photos' : 'Add photos'} />
      )}
    </div>
  )
}

export default function SaddleBuilder() {
  const { style: styleId } = useParams()
  const [config, setConfig] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [selections, setSelections] = useState({})
  const [page, setPage] = useState(0)
  const [photos, setPhotos] = useState({})
  // The saddle card sticks just under the site header, whatever height the header has on this device.
  useEffect(() => {
    const header = document.querySelector('.bnx-header')
    if (!header) return
    const set = () => document.documentElement.style.setProperty('--bnx-header-h', `${header.offsetHeight}px`)
    set()
    const ro = new ResizeObserver(set)
    ro.observe(header)
    return () => ro.disconnect()
  }, [])

  const [contact, setContact] = useState({ name: '', email: '', phone: '', address: '', postalCode: '' })
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [trackPath, setTrackPath] = useState('')
  const [orderNumber, setOrderNumber] = useState('')
  const [error, setError] = useState('')
  const topRef = useRef(null)
  const sendingRef = useRef(false)

  useEffect(() => {
    let live = true
    setLoadError('')
    fetchBuilderConfig()
      .then((c) => live && setConfig(c))
      .catch(() => live && setLoadError('We couldn’t load the saddle builder just now. Please check your connection and try again.'))
    return () => {
      live = false
    }
  }, [attempt])

  const style = config?.styles.find((s) => s.id === styleId)

  // Restore a saved build for this style, filling in standard options.
  useEffect(() => {
    if (!config || !style) return
    const saved = loadSaved()
    const base = saved.selections || {}
    setSelections(withDefaults(config, style.id, base))
    setPage(0)
    setSubmitted(false)
  }, [config, style?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!style) return
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ styleId: style.id, selections }))
    } catch {
      /* storage unavailable */
    }
  }, [style, selections])

  const steps = useMemo(() => (config && style ? visibleSteps(config, style.id, selections) : []), [config, style, selections])
  const pages = useMemo(() => {
    if (!config) return []
    const list = config.groups
      .map((g) => ({ ...g, steps: steps.filter((s) => s.group === g.id) }))
      .filter((g) => g.steps.length)
    return [...list, { id: 'review', label: 'Review', steps: [] }]
  }, [config, steps])

  const current = pages[Math.min(page, pages.length - 1)]
  const isReview = current?.id === 'review'

  const lines = useMemo(() => {
    if (!style) return []
    return steps
      .map((step) => {
        const value = selections[step.id]
        if (!value) return null
        const opt = optionsFor(step, style.id).find((o) => o.value === value)
        return { step, value, price: opt?.price || 0, group: step.group }
      })
      .filter(Boolean)
  }, [steps, selections, style])

  const total = style ? style.basePrice + lines.reduce((sum, l) => sum + l.price, 0) : 0
  const missingFor = (pg) => pg.steps.filter((s) => s.required && !selections[s.id])
  const firstIncomplete = pages.findIndex((pg) => pg.id !== 'review' && missingFor(pg).length)
  const canSubmit = firstIncomplete === -1

  function setValue(id, value) {
    setSelections((s) => ({ ...s, [id]: value }))
  }

  function goTo(i) {
    setPage(i)
    requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: 'smooth' }))
  }

  function startOver() {
    setSelections(withDefaults(config, style.id, {}))
    goTo(0)
  }

  const swatchOf = (id) => {
    const step = steps.find((s) => s.id === id)
    if (!step) return undefined
    const o = optionsFor(step, style.id).find((x) => x.value === selections[id])
    return o ? o.swatch : undefined
  }

  const preview = useMemo(() => {
    if (!style) return null
    const leather = swatchOf('leather')
    return {
      skirt: SKIRT_BY_OPTION[selections.skirtOption] || style.skirt,
      leather: leather || undefined,
      accent: swatchOf('carved') || undefined,
      stitch: swatchOf('buckstitch') || undefined,
      seatFill: swatchOf('suede') || leather || undefined,
      seatKind: selections.seatStyle || 'Padded Suede Seat',
      braidedHorn: selections.horn === 'White Rawhide Braided Horn',
      cantleHeight: parseFloat(selections.cantle) || 5,
      cheyenneRoll: selections.cantleStyle === 'Cheyenne Roll',
      safePommel: selections.pommel === 'Safe style',
      squareJockey: selections.jockey === 'Square Jockey',
      fenderThrough: selections.fender === 'Fender through the seat',
    }
  }, [style, steps, selections]) // eslint-disable-line react-hooks/exhaustive-deps

  const refPhoto = REFERENCE_PHOTOS[selections.leather]

  async function handleSubmit(e) {
    e.preventDefault()
    if (!canSubmit || sendingRef.current) return
    sendingRef.current = true
    setSubmitting(true)
    setError('')
    try {
      const created = await submitCustomOrder({
        name: contact.name,
        email: contact.email,
        phone: contact.phone.trim(),
        address: contact.address.trim(),
        postalCode: contact.postalCode.trim(),
        images: Object.entries(photos).flatMap(([section, list]) => list.map((p) => ({ section, data: p.url }))),
        build: { styleId: style.id, selections },
      })
      setTrackPath(created?.order?.trackPath || '')
      setOrderNumber(created?.order?.orderNumber || '')
      if (created?.order?.trackPath) rememberOrder(created.order.trackPath, `${style.name} saddle`)
      setSubmitted(true)
      try {
        localStorage.removeItem(STORAGE_KEY)
      } catch {
        /* ignore */
      }
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.')
    } finally {
      sendingRef.current = false
      setSubmitting(false)
    }
  }

  if (loadError || !config) {
    return (
      <div className="bnx-page">
        <Header />
        <div className="bnx-builder-status">
          {loadError || 'Loading the builder…'}
          {loadError && (
            <div style={{ marginTop: 20 }}>
              <Button type="button" onClick={() => setAttempt((n) => n + 1)}>Try again</Button>
            </div>
          )}
        </div>
        <Footer />
      </div>
    )
  }

  if (!styleId || !style) {
    return (
      <div className="bnx-page">
        <Header />
        <StyleChooser config={config} />
        <Footer />
      </div>
    )
  }

  const missing = current && !isReview ? missingFor(current) : []

  const stepNav = (
    <div className="bnx-builder__nav bnx-builder__nav--step">
      {page > 0 ? (
        <Button variant="dark" type="button" onClick={() => goTo(page - 1)}>&larr; Back</Button>
      ) : (
        <Button variant="dark" to="/build">&larr; Style</Button>
      )}
      <Button variant="brass" type="button" disabled={missing.length > 0} onClick={() => goTo(page + 1)}>
        {page === pages.length - 2 ? 'Review' : 'Continue'} &rarr;
      </Button>
    </div>
  )

  return (
    <div className="bnx-page">
      <Header />

      <nav className="bnx-breadcrumb" aria-label="Breadcrumb">
        <Link to="/">Home</Link> / <Link to="/custom">Custom</Link> / <Link to="/build">Builder</Link> / {style.name}
      </nav>

      <section className="bnx-builder" ref={topRef}>
        <div className="bnx-builder__grid container">
          <div className="bnx-builder__main">
            <ol className="bnx-stepper" aria-label="Build progress">
              {pages.map((pg, i) => {
                const done = pg.id !== 'review' && missingFor(pg).length === 0 && i < page
                return (
                  <li key={pg.id} className={`${i === page ? 'is-current' : ''} ${done ? 'is-done' : ''}`}>
                    <button type="button" onClick={() => goTo(i)} disabled={i > page && firstIncomplete !== -1 && i > firstIncomplete}>
                      <span className="bnx-stepper__n">{done ? '✓' : i + 1}</span>
                      <span className="bnx-stepper__label">{pg.label}</span>
                    </button>
                  </li>
                )
              })}
            </ol>

            {submitted ? (
              <div className="bnx-builder__done">
                <div className="bnx-builder__eyebrow">Build brief received{orderNumber ? ` · Order ${orderNumber}` : ''}</div>
                <h1>Thank you — your {style.name} saddle is in.</h1>
                <p>
                  We will confirm every detail by email within two business days, then send build-journal photos as your saddle
                  comes together. Estimated total {formatMoney(total)}; custom builds take {config.leadTime}.
                </p>
                <div className="bnx-builder__nav">
                  {trackPath && <Button to={trackPath} variant="brass">Track your order</Button>}
                  <Button to="/" variant="dark">Back home</Button>
                  <Button to="/build" variant="brass">Build another</Button>
                </div>
              </div>
            ) : !isReview ? (
              <div className="bnx-builder__page">
                <div className="bnx-builder__eyebrow">
                  Step {page + 1} of {pages.length} · {current.label}
                </div>
                {current.steps.map((step) => (
                  <StepBlock
                    key={step.id}
                    step={step}
                    styleId={style.id}
                    value={selections[step.id]}
                    onChange={(v) => setValue(step.id, v)}
                    photos={photos[step.photos]}
                    onPhotos={(list) => setPhotos((p) => ({ ...p, [step.photos]: list }))}
                  />
                ))}

                {missing.length > 0 && (
                  <p className="bnx-builder__hint">Still to choose: {missing.map((s) => s.label.toLowerCase()).join(', ')}.</p>
                )}
                {stepNav}
              </div>
            ) : (
              <div className="bnx-builder__page">
                <div className="bnx-builder__eyebrow">Final step · Review</div>
                <h1 className="bnx-builder__h1">Review your build</h1>

                {!canSubmit && (
                  <p className="bnx-builder__hint">
                    A few fit details are still missing.{' '}
                    <button type="button" className="bnx-linkbtn" onClick={() => goTo(firstIncomplete)}>
                      Go back to {pages[firstIncomplete].label}
                    </button>
                  </p>
                )}

                <div className="bnx-review">
                  {pages
                    .filter((pg) => pg.id !== 'review')
                    .map((pg, i) => {
                      const rows = lines.filter((l) => l.group === pg.id)
                      if (!rows.length) return null
                      return (
                        <div className="bnx-review__group" key={pg.id}>
                          <div className="bnx-review__head">
                            <h3>{pg.label}</h3>
                            <button type="button" className="bnx-linkbtn" onClick={() => goTo(i)}>Edit</button>
                          </div>
                          {rows.map((l) => (
                            <div className="bnx-review__row" key={l.step.id}>
                              <span>{l.step.label}</span>
                              <strong>
                                {l.value}
                                {l.price > 0 && <em> +{formatMoney(l.price)}</em>}
                              </strong>
                            </div>
                          ))}
                        </div>
                      )
                    })}
                </div>

                <form className="bnx-builder__form" onSubmit={handleSubmit}>
                  <h3>Where should we send your build sheet?</h3>
                  <input className="bnx-field" type="text" required placeholder="Full name" value={contact.name} onChange={(e) => setContact((c) => ({ ...c, name: e.target.value }))} />
                  <input className="bnx-field" type="email" required placeholder="Email" value={contact.email} onChange={(e) => setContact((c) => ({ ...c, email: e.target.value }))} />
                  <input className="bnx-field" type="tel" required pattern="[0-9+()\-\s.]{7,}" title="Enter a valid phone number (at least 7 digits)" autoComplete="tel" placeholder="Phone / WhatsApp" value={contact.phone} onChange={(e) => setContact((c) => ({ ...c, phone: e.target.value }))} />
                  <input className="bnx-field" type="text" required minLength={8} autoComplete="street-address" placeholder="Full shipping address (street, city, country)" value={contact.address} onChange={(e) => setContact((c) => ({ ...c, address: e.target.value }))} />
                  <input className="bnx-field" type="text" required minLength={3} maxLength={12} autoComplete="postal-code" placeholder="ZIP / Postal code" value={contact.postalCode} onChange={(e) => setContact((c) => ({ ...c, postalCode: e.target.value }))} />
                  <p className="bnx-builder__fine">
                    Submitting this sends us your build brief — nothing is charged now. We confirm every detail and the final price
                    with you by email before we begin.
                  </p>
                  {error && <div className="bnx-builder__error">{error}</div>}
                  <div className="bnx-builder__nav bnx-builder__nav--step">
                    <Button variant="dark" type="button" onClick={() => goTo(page - 1)}>&larr; Back</Button>
                    <Button variant="brass" type="submit" disabled={submitting || !canSubmit}>
                      {submitting ? 'Sending…' : 'Send brief'}
                    </Button>
                  </div>
                </form>
              </div>
            )}
          </div>

          <aside className="bnx-builder__aside" aria-label="Your saddle and price">
            <div className="bnx-builder__card">
              <div className="bnx-builder__card-head">
                <div>
                  <div className="bnx-builder__eyebrow">Your saddle</div>
                  <div className="bnx-builder__style">{style.name}</div>
                </div>
                <Link to="/build" className="bnx-linkbtn">Change style</Link>
              </div>
              <div className="bnx-builder__preview">
                <SaddlePreview {...preview} />
              </div>
              <p className="bnx-builder__fine">Illustration — it updates as you choose. We confirm your full build sheet by email.</p>
              {refPhoto && (
                <div className="bnx-builder__ref">
                  <img src={`/images/${refPhoto}.jpg`} alt="A BnX saddle in a similar colour" loading="lazy" />
                  <span>A BnX build in a similar colour</span>
                </div>
              )}
            </div>

            <div className="bnx-builder__card bnx-builder__total">
              <div className="bnx-builder__total-row">
                <span>Estimated total</span>
                <strong>{formatMoney(total)}</strong>
              </div>
              <ul>
                <li><span>{style.name} base</span><span>{formatMoney(style.basePrice)}</span></li>
                {lines.filter((l) => l.price > 0).map((l) => (
                  <li key={l.step.id}><span>{l.step.label}</span><span>+{formatMoney(l.price)}</span></li>
                ))}
              </ul>
              <div className="bnx-builder__fine">Ready in {config.leadTime}. Shipping and duties are quoted separately.</div>
              <button type="button" className="bnx-linkbtn" onClick={startOver}>Start over</button>
            </div>
          </aside>
        </div>
        {!submitted && (
          <div className="bnx-builder__bar">
            <div className="bnx-builder__bar-total">
              <small>Estimated total</small>
              <strong>{formatMoney(total)}</strong>
            </div>
            <span className="bnx-builder__bar-lead">{style.name}</span>
          </div>
        )}
      </section>

      <Footer />
    </div>
  )
}
