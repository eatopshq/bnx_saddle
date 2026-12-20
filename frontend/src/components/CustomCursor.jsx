import { useEffect, useRef } from 'react'
import './CustomCursor.css'

const INTERACTIVE_SELECTOR = 'a, button, input, select, textarea, [role="button"], .bnx-runner__stage'

/**
 * A small brass ring that trails the pointer with a touch of lag, and
 * blooms into a filled dot over anything interactive. Desktop/mouse only —
 * bails out entirely on touch devices and respects reduced-motion.
 */
export default function CustomCursor() {
  const dotRef = useRef(null)
  const ringRef = useRef(null)

  useEffect(() => {
    const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!canHover || reduced) return

    document.body.classList.add('bnx-cursor-active')

    const dot = dotRef.current
    const ring = ringRef.current
    let mouseX = -100
    let mouseY = -100
    let ringX = -100
    let ringY = -100
    let raf = null

    function onMove(e) {
      mouseX = e.clientX
      mouseY = e.clientY
      dot.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0)`
    }

    function onOver(e) {
      if (e.target.closest?.(INTERACTIVE_SELECTOR)) ring.classList.add('is-active')
    }
    function onOut(e) {
      if (e.target.closest?.(INTERACTIVE_SELECTOR)) ring.classList.remove('is-active')
    }
    function onDown() {
      ring.classList.add('is-pressed')
    }
    function onUp() {
      ring.classList.remove('is-pressed')
    }
    function onLeaveWindow() {
      dot.style.opacity = '0'
      ring.style.opacity = '0'
    }
    function onEnterWindow() {
      dot.style.opacity = '1'
      ring.style.opacity = '1'
    }

    function tick() {
      // Higher = ring catches up faster (less drag). 0.18 felt heavy; 0.5 is snappy.
      ringX += (mouseX - ringX) * 0.5
      ringY += (mouseY - ringY) * 0.5
      ring.style.transform = `translate3d(${ringX}px, ${ringY}px, 0)`
      raf = requestAnimationFrame(tick)
    }

    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseover', onOver)
    window.addEventListener('mouseout', onOut)
    window.addEventListener('mousedown', onDown)
    window.addEventListener('mouseup', onUp)
    document.addEventListener('mouseleave', onLeaveWindow)
    document.addEventListener('mouseenter', onEnterWindow)
    raf = requestAnimationFrame(tick)

    return () => {
      document.body.classList.remove('bnx-cursor-active')
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseover', onOver)
      window.removeEventListener('mouseout', onOut)
      window.removeEventListener('mousedown', onDown)
      window.removeEventListener('mouseup', onUp)
      document.removeEventListener('mouseleave', onLeaveWindow)
      document.removeEventListener('mouseenter', onEnterWindow)
      if (raf) cancelAnimationFrame(raf)
    }
  }, [])

  return (
    <>
      <div ref={ringRef} className="bnx-cursor-ring" aria-hidden="true" />
      <div ref={dotRef} className="bnx-cursor-dot" aria-hidden="true" />
    </>
  )
}
