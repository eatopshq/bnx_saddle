import './Marquee.css'

export default function Marquee({ text = 'BUILT TO ENDURE — SHIPPED WORLDWIDE — MADE BY HAND IN INDIA — ' }) {
  return (
    <section className="bnx-marquee">
      <div className="bnx-marquee__track" data-bnx-anim="1">
        <span className="bnx-marquee__text">{text.repeat(2)}</span>
        <span className="bnx-marquee__text">{text.repeat(2)}</span>
      </div>
    </section>
  )
}
