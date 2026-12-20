// Google Analytics 4. Measurement IDs are public. VITE_GA_MEASUREMENT_ID can
// override the default (e.g. set it empty to disable tracking locally).
const GA_ID = import.meta.env.VITE_GA_MEASUREMENT_ID ?? 'G-2HYDB2ZXG8'

export function initAnalytics() {
  if (!GA_ID || typeof window === 'undefined') return

  const script = document.createElement('script')
  script.async = true
  script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`
  document.head.appendChild(script)

  window.dataLayer = window.dataLayer || []
  function gtag() {
    window.dataLayer.push(arguments)
  }
  window.gtag = gtag
  gtag('js', new Date())
  // send_page_view: false — App.jsx sends one explicitly per route change
  // via trackPageView(), since gtag's automatic pageview fires once on the
  // initial script load and won't see later client-side navigations.
  gtag('config', GA_ID, { send_page_view: false })
}

export function trackPageView(path) {
  if (!GA_ID || typeof window.gtag !== 'function') return
  window.gtag('event', 'page_view', { page_path: path })
}
