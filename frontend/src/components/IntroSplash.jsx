import { useEffect, useState } from 'react'
import './IntroSplash.css'

const KEY = 'bnx-intro-seen'

/** First-visit-only brand intro: logo, a brass progress line, then a fade. Never for reduced-motion users. */
export default function IntroSplash() {
  const [phase, setPhase] = useState(() => {
    try {
      if (sessionStorage.getItem(KEY)) return 'off'
    } catch {
      /* storage blocked */
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return 'off'
    return 'show'
  })

  useEffect(() => {
    if (phase !== 'show') return undefined
    document.body.style.overflow = 'hidden'
    const leave = setTimeout(() => setPhase((p) => (p === 'show' ? 'leave' : p)), 1300)
    const done = setTimeout(() => setPhase('off'), 1950)
    return () => {
      clearTimeout(leave)
      clearTimeout(done)
      document.body.style.overflow = ''
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (phase !== 'off') return
    document.body.style.overflow = ''
    try {
      sessionStorage.setItem(KEY, '1')
    } catch {
      /* ignore */
    }
  }, [phase])

  if (phase === 'off') return null

  return (
    <div className={`bnx-intro ${phase === 'leave' ? 'is-leaving' : ''}`} aria-hidden="true" onClick={() => setPhase('off')}>
      <img src="/images/logo-bnx.png" alt="" width="132" height="132" className="bnx-intro__logo" />
      <div className="bnx-intro__line">
        <span />
      </div>
      <div className="bnx-intro__tag">Hand-built saddles since 2003</div>
    </div>
  )
}
