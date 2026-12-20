import './TrustStrip.css'

const ITEMS = ['23+ Years', 'Custom Hand-Built Trees', 'Ships Worldwide', 'You Watch It Built']

export default function TrustStrip() {
  return (
    <section className="bnx-trust-strip">
      {ITEMS.map((item) => (
        <div className="bnx-trust-strip__item" key={item}>
          <span className="bnx-trust-strip__dot" />
          {item}
        </div>
      ))}
    </section>
  )
}
