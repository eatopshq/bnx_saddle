import { Header, Footer, Button } from '../components/index.js'

/** Placeholder for routes not yet built — the brief calls for Home + one PDP first, then a review pause. */
export default function ComingSoon() {
  return (
    <div className="bnx-page">
      <Header />
      <section className="section container" style={{ textAlign: 'center', minHeight: '40vh' }}>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, letterSpacing: '0.15em', color: 'var(--antique-brass)', textTransform: 'uppercase' }}>
          Coming soon
        </div>
        <h1 style={{ fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: 'var(--text-display-md)', margin: '12px 0 20px' }}>
          This page hasn&rsquo;t been built yet.
        </h1>
        <p style={{ opacity: 0.75, maxWidth: 480, margin: '0 auto 24px' }}>
          Home and the BXBR 4076 product page are up for review first. Everything else follows after approval.
        </p>
        <Button to="/">Back to Home</Button>
      </section>
      <Footer />
    </div>
  )
}
