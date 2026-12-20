import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Header,
  Footer,
  BuckstitchDivider,
  Marquee,
  ProductCard,
  TestimonialCard,
  EmailCapture,
  FinancingBand,
  Button,
  ImageSlot,
  Reveal,
} from '../components/index.js'
import ImageMarquee from '../components/ImageMarquee.jsx'
import StitchMark from '../components/StitchMark.jsx'
import IntroSplash from '../components/IntroSplash.jsx'
import FloatingPromo from '../components/FloatingPromo.jsx'
import { useProducts } from '../lib/useProducts.js'
import { useSiteSettings } from '../lib/useContent.js'
import { secondPhotoFor } from '../lib/productDisplay.js'
import { formatMoney } from '../lib/pricing.js'
import {
  hero,
  disciplines,
  testimonials,
  fitSection,
  priceArgument,
  tackBand,
  topPick,
  contact,
  whyTrustDetailed,
  faqs,
} from '../data/copy.js'
import { driveImages } from '../data/driveImages.js'
import './Home.css'
import './HomeRevamp.css'

const TRUST = [
  { label: '23+ years', note: 'In the equestrian business' },
  { label: 'Our own trees', note: 'Hand-built in-house · 5-year warranty' },
  { label: '28–31 day builds', note: 'Photos at every stage' },
  { label: 'Ships worldwide', note: 'US, Canada, Australia & beyond' },
]

const BUILD_STEPS = [
  { n: '01', title: 'Pick a base shape', body: 'Short round, classic round, square, diamond or lightweight — start with the skirt you like.' },
  { n: '02', title: 'Shape every detail', body: 'Fit, leather, buckstitch, seat and tack. A live preview and running price follow every choice.' },
  { n: '03', title: 'We confirm, then build', body: 'Your build sheet is confirmed by email, then built by hand in 28–31 days with photos along the way.' },
]

const BUILD_STYLES = [
  { id: 'short-round', name: 'Short round', image: '/images/style-short-round.jpg' },
  { id: 'classic-round', name: 'Classic round', image: '/images/style-classic-round.jpg' },
  { id: 'square', name: 'Square', image: '/images/style-square.jpg' },
  { id: 'diamond', name: 'Diamond', image: '/images/style-diamond.jpg' },
  { id: 'lightweight', name: 'Lightweight', image: '/images/style-lightweight.jpg' },
]

export default function Home() {
  const { products } = useProducts()
  const settings = useSiteSettings()
  const featured =
    products?.find((p) => p.sku === settings.topPickSku && p.type === 'saddle' && !p.hidden) ||
    products?.find((p) => p.sku === topPick.sku && p.type === 'saddle')
  const tackProducts = (products || []).filter((p) => p.type !== 'saddle').slice(0, 4)
  const featuredPhoto = featured ? secondPhotoFor(featured) || featured.photoSrc || driveImages.blackTealAngle : undefined

  const heroMediaRef = useRef(null)
  const slides = driveImages.heroSlides
  const [slide, setSlide] = useState(0)
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const t = setInterval(() => {
      if (!document.hidden) setSlide((i) => (i + 1) % slides.length)
    }, 6000)
    return () => clearInterval(t)
  }, [slide, slides.length])
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let raf = null
    function onScroll() {
      if (raf) return
      raf = requestAnimationFrame(() => {
        const shift = Math.min(window.scrollY * 0.25, 140)
        if (heroMediaRef.current) heroMediaRef.current.style.transform = `translate3d(0, ${shift}px, 0)`
        raf = null
      })
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <div className="bnx-page">
      <IntroSplash />
      <Header />

      <section className="bnx-hero">
        <div className="bnx-hero__media-wrap" ref={heroMediaRef}>
          <div className="bnx-hero__media" data-bnx-anim="1">
            {slides.map((s, i) => (
              <div key={s.src} className={`bnx-hero__slide ${i === slide ? 'is-active' : ''}`} aria-hidden={i !== slide}>
                <img src={s.src} alt={s.label} loading={i === 0 ? 'eager' : 'lazy'} className="bnx-image-slot bnx-image-slot--rect" />
              </div>
            ))}
          </div>
        </div>
        <div className="bnx-hero__color-grade" />
        <div className="bnx-hero__vignette" />
        <div className="bnx-hero__scrim" />
        <div className="bnx-hero__badge">
          <span>EST.</span>
          <strong>2003</strong>
        </div>
        <div className="bnx-hero__content">
          <div className="bnx-hero__eyebrow">
            <span className="bnx-hero__eyebrow-rule" />
            {hero.eyebrow}
          </div>
          <h1 className="bnx-hero__title">
            Your horse is one of a kind.
            <br /><span className="bnx-gradient-text">Your saddle should be too.</span>
          </h1>
          <p className="bnx-hero__subtitle">{hero.subtitle}</p>
          <div className="bnx-hero__ctas">
            <Button to="/saddles" className="bnx-hero__cta">{hero.cta} <span>&rarr;</span></Button>
            <Link to="/build" className="bnx-hero__ghost">Build your own</Link>
          </div>
          <div className="bnx-hero__proof">Ridden in the USA · Canada · Mexico · Australia</div>
        </div>
        <div className="bnx-hero__dots" role="tablist" aria-label="Hero slideshow">
          {slides.map((s, i) => (
            <button
              key={s.src}
              type="button"
              role="tab"
              aria-selected={i === slide}
              aria-label={`Show photo ${i + 1}: ${s.label}`}
              className={i === slide ? 'is-active' : ''}
              onClick={() => setSlide(i)}
            />
          ))}
        </div>
        <div className="bnx-hero__scroll-cue">
          <span />
          Scroll
        </div>
      </section>

      <section className="bnx-trustband" aria-label="Why riders trust BnX">
        <ul className="bnx-trustband__list">
          {TRUST.map((t) => (
            <li key={t.label}>
              <StitchMark className="bnx-trustband__mark" />
              <div>
                <strong>{t.label}</strong>
                <span>{t.note}</span>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <Reveal as="section" className="bnx-sec bnx-sec--dark bnx-rides">
        <div className="bnx-sec__inner">
          <div className="bnx-sec__head bnx-sec__head--split">
            <div>
              <div className="bnx-sec__eyebrow">By discipline</div>
              <h2 className="bnx-sec__title">Shop by ride</h2>
            </div>
            <Button to="/saddles" variant="link">All saddles &rarr;</Button>
          </div>
          <div className="bnx-rides__grid">
            {disciplines.map((d) => (
              <Link key={d.slug} to={`/saddles/${d.slug}`} className="bnx-ride">
                <div className="bnx-ride__photo">
                  <ImageSlot id={`ride-${d.slug}`} label={`${d.name} saddle`} src={d.image} shape="rect" />
                </div>
                <div className="bnx-ride__name">{d.name}</div>
                <div className="bnx-ride__desc">{d.eyebrow || d.description}</div>
              </Link>
            ))}
          </div>
        </div>
      </Reveal>

      {featured && (
        <Reveal as="section" className="bnx-sec bnx-sec--light bnx-featured">
          <div className="bnx-sec__inner bnx-featured__grid">
            <div className="bnx-featured__photo">
              <ImageSlot id="home-featured-product" label={`Product photo — ${featured.sku}`} src={featuredPhoto} shape="rect" />
              {featured.discountRibbon && <div className="bnx-featured__ribbon">{featured.discountRibbon}</div>}
            </div>
            <div className="bnx-featured__sheet">
              <div className="bnx-featured__eyebrow">{topPick.eyebrow}</div>
              <h2 className="bnx-featured__name">{featured.name}</h2>
              <div className="bnx-featured__sku">{featured.sku}</div>
              <dl className="bnx-featured__specs">
                <div><dt>Leather</dt><dd>{featured.builderPlate?.Front || '—'}</dd></div>
                <div><dt>Tree</dt><dd>{featured.builderPlate?.Tree || 'Hand-built, 5-year warranty'}</dd></div>
                <div><dt>Seat</dt><dd>{(featured.builderPlate?.['Seat & Color'] || '').split(',')[0] || 'Padded'}, 10"–17"</dd></div>
                {featured.variants?.['Gullet Size'] && <div><dt>Gullet</dt><dd>{featured.variants['Gullet Size'].join(' · ')}</dd></div>}
                <div><dt>Lead time</dt><dd>{featured.leadTime || '28–31 days'}</dd></div>
                <div className="bnx-featured__price-row"><dt>Price</dt><dd>{formatMoney(featured.price)}</dd></div>
              </dl>
              <div className="bnx-featured__actions">
                <Button to={`/product/${featured.sku.replace(/\s+/g, '-')}`}>Start build</Button>
                <Button to={`/product/${featured.sku.replace(/\s+/g, '-')}`} variant="link">View full spec &rarr;</Button>
              </div>
            </div>
          </div>
        </Reveal>
      )}

      <Reveal as="section" className="bnx-sec bnx-sec--dark bnx-buildit">
        <div className="bnx-sec__inner">
          <div className="bnx-buildit__head">
            <div>
              <div className="bnx-sec__eyebrow">Custom builds</div>
              <h2 className="bnx-sec__title">Design it. We build it.</h2>
            </div>
            <p className="bnx-sec__lede">
              Choose your skirt shape, then shape every detail — leather, buckstitch, seat and tack — with the price updating as you go.
            </p>
          </div>

          <ol className="bnx-buildit__steps">
            {BUILD_STEPS.map((s) => (
              <li key={s.n} className="bnx-stitchcard">
                <StitchMark className="bnx-buildit__num">{s.n}</StitchMark>
                <h3>{s.title}</h3>
                <p>{s.body}</p>
              </li>
            ))}
          </ol>

          <div className="bnx-buildit__styles" role="list" aria-label="Start with a saddle shape">
            {BUILD_STYLES.map((s) => (
              <Link key={s.id} to={`/build/${s.id}`} className="bnx-buildit__style" role="listitem">
                <span className="bnx-buildit__style-photo">
                  <img src={s.image} alt={`${s.name} skirt saddle`} loading="lazy" />
                </span>
                <span className="bnx-buildit__style-name">{s.name}</span>
              </Link>
            ))}
          </div>

          <div className="bnx-buildit__actions">
            <Button to="/build">Start building &rarr;</Button>
            <Button to="/custom" variant="link">How custom orders work</Button>
          </div>
        </div>
      </Reveal>

      <Reveal as="section" className="bnx-sec bnx-sec--light bnx-recent-builds">
        <div className="bnx-sec__inner">
          <div className="bnx-sec__head">
            <div className="bnx-sec__eyebrow">Fresh off the bench</div>
            <h2 className="bnx-sec__title">Recent builds</h2>
            <p className="bnx-sec__lede">A few of the saddles finished this season, photographed just before they shipped.</p>
          </div>
        </div>
        <ImageMarquee images={driveImages.recentBuilds} tall speed="70s" />
      </Reveal>

      <Reveal as="section" className="bnx-sec bnx-sec--deep bnx-why">
        <div className="bnx-sec__inner bnx-why__grid">
          <div className="bnx-why__lead">
            <div className="bnx-sec__eyebrow">Why BnX</div>
            <h2 className="bnx-sec__title">Built different, start to finish.</h2>
            <p className="bnx-sec__lede">One workshop, one standard — from the tree up.</p>
            <Button to="/story" variant="link">Our story &rarr;</Button>
          </div>
          <ol className="bnx-why__list">
            {whyTrustDetailed.map((w, i) => (
              <li key={w.title}>
                <span className="bnx-why__n">{String(i + 1).padStart(2, '0')}</span>
                <div>
                  <h3>{w.title}</h3>
                  <p>{w.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </Reveal>

      <Reveal as="section" className="bnx-sec bnx-sec--light bnx-fit-section">
        <div className="bnx-sec__inner">
          <div className="bnx-fit-section__grid">
            <div>
              <div className="bnx-sec__eyebrow">{fitSection.eyebrow}</div>
              <h2 className="bnx-sec__title">{fitSection.title}</h2>
              <p className="bnx-fit-section__lead">{fitSection.lead}</p>
              <p className="bnx-sec__lede">{fitSection.intro}</p>
            </div>
            <div className="bnx-fit-section__columns">
              {fitSection.columns.map((c) => (
                <div className="bnx-fit-section__column" key={c.label}>
                  <div className="bnx-fit-section__column-label">{c.label}</div>
                  <p>{c.body}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="bnx-fit-section__closing">
            <p>{fitSection.closing}</p>
            <div className="bnx-fit-section__actions">
              <Button to={fitSection.ctaPrimary.to}>{fitSection.ctaPrimary.label} &rarr;</Button>
              <Button href={fitSection.ctaSecondary.href} variant="dark">{fitSection.ctaSecondary.label}</Button>
            </div>
          </div>
        </div>
      </Reveal>

      <Reveal as="section" className="bnx-sec bnx-sec--deep bnx-price-argument">
        <div className="bnx-sec__inner">
          <div className="bnx-price-argument__top">
            <div>
              <div className="bnx-sec__eyebrow">{priceArgument.eyebrow}</div>
              <h2 className="bnx-sec__title">{priceArgument.title}</h2>
              {priceArgument.paragraphs.map((p, i) => <p className="bnx-sec__lede" key={i}>{p}</p>)}
            </div>
            <blockquote className="bnx-price-argument__emphasis">{priceArgument.emphasis}</blockquote>
          </div>
          <div className="bnx-price-argument__table-wrap">
            <table className="bnx-price-argument__table">
              <thead>
                <tr>
                  <td />
                  {priceArgument.columns.map((c, i) => (
                    <th scope="col" key={c} className={i === 0 ? 'is-ours' : undefined}>{c}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {priceArgument.rows.map((r) => (
                  <tr key={r.label}>
                    <th scope="row">{r.label}</th>
                    {r.values.map((v, i) => (
                      <td key={i} data-label={priceArgument.columns[i]} className={i === 0 ? 'is-ours' : undefined}>{v}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="bnx-price-argument__note">{priceArgument.comparisonNote}</p>
        </div>
      </Reveal>

      {tackProducts.length > 0 && (
        <Reveal as="section" className="bnx-sec bnx-sec--light bnx-tack-band">
          <div className="bnx-sec__inner">
            <div className="bnx-sec__head bnx-sec__head--split">
              <div>
                <div className="bnx-sec__eyebrow">{tackBand.label}</div>
                <p className="bnx-tack-band__copy">{tackBand.copy}</p>
              </div>
              <Button to={tackBand.cta.to} variant="link">{tackBand.cta.label} &rarr;</Button>
            </div>
            <div className="bnx-tack-band__grid">
              {tackProducts.map((p) => (
                <ProductCard
                  key={p.sku}
                  sku={p.sku}
                  name={p.name}
                  price={p.price}
                  photoLabel={p.photoLabel}
                  photoSrc={p.photoSrc}
                  secondPhotoSrc={secondPhotoFor(p)}
                  quickSpec={p.quickSpec}
                  stockStatus={p.stockStatus}
                  leadTime={p.leadTime}
                  discountRibbon={p.discountRibbon}
                />
              ))}
            </div>
          </div>
        </Reveal>
      )}

      <Reveal as="section" className="bnx-sec bnx-sec--deep bnx-testimonials">
        <div className="bnx-sec__inner">
          <div className="bnx-sec__head bnx-sec__head--split">
            <div>
              <div className="bnx-sec__eyebrow">Ridden By</div>
              <h2 className="bnx-sec__title">Reviews</h2>
            </div>
            <div className="bnx-testimonials__links">
              <Button to="/ridden-by" variant="link">Read more reviews &rarr;</Button>
              <Button href={`${contact.facebook}/reviews`} variant="link">See our Facebook reviews &rarr;</Button>
            </div>
          </div>
          <div className="bnx-testimonials__grid">
            {testimonials.map((t) => (
              <TestimonialCard key={t.attribution} quote={t.quote} attribution={t.attribution} name={t.name} photo={t.photo} />
            ))}
          </div>
        </div>
      </Reveal>

      <Reveal as="section" className="bnx-sec bnx-sec--light bnx-homefaq">
        <div className="bnx-sec__inner bnx-homefaq__grid">
          <div>
            <div className="bnx-sec__eyebrow">Good to know</div>
            <h2 className="bnx-sec__title">Questions, answered.</h2>
            <Button to="/faq" variant="link">All FAQs &rarr;</Button>
          </div>
          <div className="bnx-homefaq__list">
            {faqs.slice(0, 5).map((f) => (
              <details key={f.q}>
                <summary>{f.q}</summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </Reveal>

      <BuckstitchDivider background="var(--leather-espresso)" />
      <Marquee />

      <section className="bnx-sec bnx-sec--deep bnx-signup-band">
        <div className="bnx-sec__inner bnx-signup-band__grid">
          <EmailCapture />
          <FinancingBand />
        </div>
      </section>

      <FloatingPromo />
      <Footer />
    </div>
  )
}
