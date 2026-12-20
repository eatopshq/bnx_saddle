import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import StitchMark from './StitchMark.jsx'
import './FloatingPromo.css'

const KEY = 'bnx-promo-dismissed'

/** A compact stitched pill that appears after a little scrolling (wide screens only). */
export default function FloatingPromo() {
  const [dismissed, setDismissed] = useState(() => {
    try {
      return Boolean(sessionStorage.getItem(KEY))
    } catch {
      return false
    }
  })
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (dismissed) return undefined
    const onScroll = () => setVisible(window.scrollY > window.innerHeight * 0.6)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [dismissed])

  if (dismissed) return null

  function close() {
    setDismissed(true)
    try {
      sessionStorage.setItem(KEY, '1')
    } catch {
      /* ignore */
    }
  }

  return (
    <aside className={`bnx-promo ${visible ? 'is-visible' : ''}`} aria-label="Build your saddle">
      <StitchMark className="bnx-promo__mark" />
      <Link to="/build" tabIndex={visible ? 0 : -1}>
        <strong>Design your saddle</strong>
        <span>28–31 day builds</span>
      </Link>
      <button type="button" className="bnx-promo__close" onClick={close} aria-label="Dismiss" tabIndex={visible ? 0 : -1}>
        &times;
      </button>
    </aside>
  )
}
