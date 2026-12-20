import { Header, Footer } from '../components/index.js'
import { careTopics } from '../data/copy.js'
import './SaddleCare.css'

export default function SaddleCare() {
  return (
    <div className="bnx-page">
      <Header />

      <section className="bnx-care-hero">
        <div className="bnx-care-hero__eyebrow">Saddle Care &amp; Fit</div>
        <h1 className="bnx-care-hero__title">Built to last. Cared for, it&rsquo;ll outlast you.</h1>
      </section>

      <section className="bnx-care-grid-section">
        <div className="bnx-care-grid">
          {careTopics.map((topic) => (
            <div className="bnx-care-card" key={topic.title}>
              <h3 className="bnx-care-card__title">{topic.title}</h3>
              <p className="bnx-care-card__body">{topic.body}</p>
            </div>
          ))}
        </div>
      </section>

      <Footer />
    </div>
  )
}
