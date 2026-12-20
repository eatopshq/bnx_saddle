import { Header, Footer, Button, TestimonialCard } from '../components/index.js'
import { riddenByTestimonials, contact } from '../data/copy.js'
import { useReviews } from '../lib/useContent.js'
import './RiddenBy.css'

const toCard = (r) => ({
  quote: r.quote,
  name: r.name,
  attribution: [r.name, r.product, r.location].filter(Boolean).join(' · ').toUpperCase(),
  source: r.source,
  sourceUrl: r.sourceUrl,
  key: `db-${r.id}`,
})

export default function RiddenBy() {
  const reviews = useReviews()
  const all = [...reviews.map(toCard), ...riddenByTestimonials]
  return (
    <div className="bnx-page">
      <Header />

      <section className="bnx-ridden-hero">
        <div className="bnx-ridden-hero__eyebrow">Ridden By</div>
        <h1 className="bnx-ridden-hero__title">Riders, worldwide.</h1>
        <p className="bnx-ridden-hero__copy">Texas to Queensland — real riders on real BnX builds.</p>
        <div className="bnx-ridden-hero__cta">
          <Button href={`${contact.facebook}/reviews`} variant="dark">Read our Facebook reviews</Button>
        </div>
      </section>

      <section className="bnx-ridden-grid-section">
        <div className="bnx-ridden-grid">
          {all.map((t) => (
            <TestimonialCard
              key={t.key || t.attribution}
              quote={t.quote}
              attribution={t.attribution}
              name={t.name}
              photo={t.photo}
              source={t.source}
              sourceUrl={t.sourceUrl}
            />
          ))}
        </div>
      </section>

      <section className="bnx-ridden-cta">
        <h2 className="bnx-ridden-cta__title">Ridden a BnX saddle?</h2>
        <p className="bnx-ridden-cta__copy">Share your testimonial and we may feature it here — or leave a review on our Facebook page.</p>
        <div className="bnx-ridden-cta__actions">
          <Button to="/faq#testimonial">Share your testimonial</Button>
          <Button href={`${contact.facebook}/reviews`} variant="dark">Review us on Facebook</Button>
        </div>
      </section>

      <Footer />
    </div>
  )
}
