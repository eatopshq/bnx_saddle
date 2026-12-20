const API_BASE = import.meta.env.VITE_API_BASE || (import.meta.env.PROD ? '' : 'http://localhost:4000')

// For plain <a href> downloads (browser navigation carries the admin
// session cookie automatically; `request()` above is for fetch() calls).
export const adminApiUrl = (path) => `${API_BASE}${path}`

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`)
  return data
}

// Auth
export const adminLogin = (password) =>
  request('/api/admin/login', { method: 'POST', body: JSON.stringify({ password }) })
export const adminLogout = () => request('/api/admin/logout', { method: 'POST' })
export const adminSession = () => request('/api/admin/session')

// Products
export const listAdminProducts = () => request('/api/admin/products')
export const getAdminProduct = (sku) => request(`/api/admin/products/${encodeURIComponent(sku)}`)
export const createProduct = (payload) =>
  request('/api/admin/products', { method: 'POST', body: JSON.stringify(payload) })
export const updateProduct = (sku, payload) =>
  request(`/api/admin/products/${encodeURIComponent(sku)}`, { method: 'PUT', body: JSON.stringify(payload) })
export const deleteProduct = (sku) =>
  request(`/api/admin/products/${encodeURIComponent(sku)}`, { method: 'DELETE' })
export const bulkUpdateProducts = (skus, fields) =>
  request('/api/admin/products/bulk', { method: 'POST', body: JSON.stringify({ skus, fields }) })

// Orders
export const listAdminOrders = (status) =>
  request(`/api/admin/orders${status ? `?status=${status}` : ''}`)
export const getAdminOrder = (id) => request(`/api/admin/orders/${id}`)
export const updateOrder = (id, payload) =>
  request(`/api/admin/orders/${id}`, { method: 'PATCH', body: JSON.stringify(payload) })
export const advanceStage = (id, stage, note, photo) =>
  request(`/api/admin/orders/${id}/stage`, { method: 'POST', body: JSON.stringify({ stage, note, photo }) })
export const shipOrder = (id, trackingId, carrier) =>
  request(`/api/admin/orders/${id}/ship`, { method: 'POST', body: JSON.stringify({ trackingId, carrier }) })
export const sendOrderConfirmation = (id) =>
  request(`/api/admin/orders/${id}/confirm`, { method: 'POST' })

// Newsletter
export const listNewsletterSubscribers = () => request('/api/admin/newsletter')
export const importNewsletterContacts = (emails) =>
  request('/api/admin/newsletter/import', { method: 'POST', body: JSON.stringify({ emails }) })

// Order conversation
export const listOrderMessages = (id) => request(`/api/admin/orders/${id}/messages`)
export const sendOrderMessage = (id, body, notify = true) =>
  request(`/api/admin/orders/${id}/messages`, { method: 'POST', body: JSON.stringify({ body, notify }) })

// Blog
export const listBlogPosts = () => request('/api/admin/content/blog')
export const saveBlogPost = (id, payload) =>
  id
    ? request(`/api/admin/content/blog/${id}`, { method: 'PUT', body: JSON.stringify(payload) })
    : request('/api/admin/content/blog', { method: 'POST', body: JSON.stringify(payload) })
export const deleteBlogPost = (id) => request(`/api/admin/content/blog/${id}`, { method: 'DELETE' })
export const importBlogPosts = (posts) =>
  request('/api/admin/content/blog/import', { method: 'POST', body: JSON.stringify({ posts }) })

// Reviews
export const listReviews = () => request('/api/admin/content/reviews')
export const createReview = (payload) =>
  request('/api/admin/content/reviews', { method: 'POST', body: JSON.stringify(payload) })
export const setReviewStatus = (id, status) =>
  request(`/api/admin/content/reviews/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) })
export const deleteReview = (id) => request(`/api/admin/content/reviews/${id}`, { method: 'DELETE' })

// Site settings
export const getAdminSettings = () => request('/api/admin/content/settings')
export const setTopPick = (sku) =>
  request('/api/admin/content/settings/top-pick', { method: 'PUT', body: JSON.stringify({ sku }) })

// Custom invoices
export const generateInvoice = (payload) =>
  request('/api/admin/invoices', { method: 'POST', body: JSON.stringify(payload) })
