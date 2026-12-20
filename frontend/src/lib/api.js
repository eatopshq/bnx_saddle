// Dev: frontend (5173) and server (4000) run separately, so calls need an
// absolute URL. Production: both are served from the same Vercel deployment
// (frontend static + /api serverless functions), so relative paths just work.
const API_BASE = import.meta.env.VITE_API_BASE || (import.meta.env.PROD ? '' : 'http://localhost:4000')

async function request(path, options) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`)
  return data
}

export const submitNewsletter = (email) =>
  request('/api/newsletter', { method: 'POST', body: JSON.stringify({ email }) })

export const submitContact = (payload) =>
  request('/api/contact', { method: 'POST', body: JSON.stringify(payload) })

export const submitCustomOrder = (payload) =>
  request('/api/orders', { method: 'POST', body: JSON.stringify(payload) })

export const fetchBuilderConfig = () => request('/api/builder/config')

export const fetchBlogPosts = () => request('/api/content/blog')
export const fetchReviews = () => request('/api/content/reviews')
export const fetchSettings = () => request('/api/content/settings')

export const fetchTrack = (id, token) => request(`/api/track/${encodeURIComponent(id)}?t=${encodeURIComponent(token || '')}`)
const ORDERS_KEY = 'bnx_my_orders'
export function rememberOrder(trackPath, label = 'Saddle order') {
  try {
    const list = JSON.parse(localStorage.getItem(ORDERS_KEY)) || []
    const next = [{ trackPath, label, at: new Date().toISOString() }, ...list.filter((o) => o.trackPath !== trackPath)].slice(0, 10)
    localStorage.setItem(ORDERS_KEY, JSON.stringify(next))
  } catch {
    /* storage unavailable */
  }
}
export function myOrders() {
  try {
    return JSON.parse(localStorage.getItem(ORDERS_KEY)) || []
  } catch {
    return []
  }
}

export const lookupOrders = (email) =>
  request('/api/track/lookup', { method: 'POST', body: JSON.stringify({ email }) })
export const sendTrackMessage = (id, token, body) =>
  request(`/api/track/${encodeURIComponent(id)}/messages`, { method: 'POST', body: JSON.stringify({ t: token, body }) })

export const submitProductRegistration = (payload) =>
  request('/api/product-registration', { method: 'POST', body: JSON.stringify(payload) })

export const fetchGameScores = () => request('/api/game-scores')

export const submitGameScore = (payload) =>
  request('/api/game-scores', { method: 'POST', body: JSON.stringify(payload) })

export const submitTestimonial = (payload) =>
  request('/api/testimonials', { method: 'POST', body: JSON.stringify(payload) })
