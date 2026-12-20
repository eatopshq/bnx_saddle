import { Header, Footer, BuckstitchDivider, ImageSlot, ImageMarquee, TestimonialCard, Button } from '../components/index.js'
import { ourStory, whyTrustDetailed, allTestimonials } from '../data/copy.js'
import { driveImages } from '../data/driveImages.js'
import './OurStory.css'

const WORKSHOP_PHOTOS = [
  { id: 'story-workshop-1', label: 'Hand-stitching', src: driveImages.storyWorkshopStitching },
  { id: 'story-workshop-2', label: 'Leather texture', src: driveImages.storyWorkshopLeather },
  { id: 'story-workshop-3', label: 'Tree & fork shaping', src: driveImages.storyWorkshopTreeShaping },
  { id: 'story-workshop-4', label: 'Hand-finished hardware', src: driveImages.storyWorkshopHardware },
]

const MARQUEE_PHOTOS = driveImages.recentBuilds

const STORY_TESTIMONIAL_NAMES = ['Gabrielle Koltiska', 'Georgia Deal', 'Mariana Ramirez Merino', 'Brianna Ringer']
const STORY_TESTIMONIALS = STORY_TESTIMONIAL_NAMES.map((name) => {
  const t = allTestimonials.find((item) => item.name === name)
  return { quote: t.quote, name: t.name, attribution: `${t.name.toUpperCase()} · ${t.product.toUpperCase()} · ${t.location.toUpperCase()}` }
})

export default function OurStory() {
  return (
    <div className="bnx-page">
      <Header />

      <section className="bnx-story-hero">
        <div className="bnx-story-hero__media">
          <ImageSlot id="story-hero" label="The BnX workshop" src={driveImages.storyHero} shape="rect" />
        </div>
        <div className="bnx-story-hero__scrim" />
        <div className="bnx-story-hero__content">
          <div className="bnx-story-hero__eyebrow">{ourStory.eyebrow}</div>
          <h1 className="bnx-story-hero__title">{ourStory.heroTitle}</h1>
        </div>
      </section>

      <section className="bnx-story-copy">
        <p className="bnx-story-copy__pull">{ourStory.pullQuote}</p>
        <p className="bnx-story-copy__body">{ourStory.paragraph2}</p>
        <h3 className="bnx-story-copy__heading">{ourStory.section2.heading}</h3>
        <p className="bnx-story-copy__body">{ourStory.section2.body}</p>
        <h3 className="bnx-story-copy__heading">{ourStory.section3.heading}</h3>
        <p className="bnx-story-copy__body">{ourStory.section3.body}</p>
      </section>

      <BuckstitchDivider background="var(--leather-espresso)" />

      <section className="section bnx-story-trust">
        <div className="bnx-story-trust__eyebrow">Why Riders Trust BnX</div>
        <div className="bnx-story-trust__grid">
          {whyTrustDetailed.map((item) => (
            <div key={item.title}>
              <div className="bnx-story-trust__title">{item.title}</div>
              <p className="bnx-story-trust__body">{item.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="section bnx-story-testimonials">
        <div className="bnx-story-testimonials__header">
          <div className="bnx-story-marquee__eyebrow">Ridden By</div>
          <h2 className="bnx-story-testimonials__title">What riders tell us</h2>
        </div>
        <div className="bnx-story-testimonials__grid">
          {STORY_TESTIMONIALS.map((t) => (
            <TestimonialCard key={t.attribution} quote={t.quote} attribution={t.attribution} name={t.name} />
          ))}
        </div>
        <div className="bnx-story-testimonials__more">
          <Button to="/ridden-by" variant="link">Read more reviews &rarr;</Button>
        </div>
      </section>

      <section className="section bnx-story-workshop">
        <div className="bnx-story-workshop__eyebrow">Inside The Workshop</div>
        <div className="bnx-story-workshop__grid">
          {WORKSHOP_PHOTOS.map((photo) => (
            <div className="bnx-story-workshop__photo" key={photo.id}>
              <ImageSlot id={photo.id} label={photo.label} src={photo.src} shape="rect" />
            </div>
          ))}
        </div>
      </section>

      <section className="bnx-story-marquee">
        <div className="bnx-story-marquee__header">
          <div className="bnx-story-marquee__eyebrow">Our Work</div>
          <h2 className="bnx-story-marquee__title">Every saddle, built to be seen</h2>
        </div>
        <ImageMarquee images={MARQUEE_PHOTOS} tall speed="60s" />
      </section>

      <Footer />
    </div>
  )
}
