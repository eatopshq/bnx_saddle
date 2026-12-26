import express from 'express'
import cors from 'cors'
import catalogRouter from './routes/catalog.js'
import cartRouter from './routes/cart.js'
import contactRouter from './routes/contact.js'
import newsletterRouter from './routes/newsletter.js'
import productRegistrationRouter from './routes/productRegistration.js'
import testimonialsRouter from './routes/testimonials.js'
import gameScoresRouter from './routes/gameScores.js'
import adminAuthRouter from './routes/adminAuth.js'
import adminProductsRouter from './routes/adminProducts.js'
import adminOrdersRouter from './routes/adminOrders.js'
import ordersRouter from './routes/orders.js'
import builderRouter from './routes/builder.js'
import contentRouter from './routes/content.js'
import orderTrackRouter from './routes/orderTrack.js'
import adminContentRouter from './routes/adminContent.js'
import adminNewsletterRouter from './routes/adminNewsletter.js'
import adminInvoicesRouter from './routes/adminInvoices.js'
import adminUploadsRouter from './routes/adminUploads.js'
import adminBuilderRouter from './routes/adminBuilder.js'

const app = express()

// Reflect the request origin (rather than "*") so the admin login cookie
// can be sent with credentials — needed in dev where the frontend (5173)
// and API (4000) are different origins. In production they're same-origin
// (both served from the Vercel deployment), so this is a no-op there.
app.use(cors({ origin: true, credentials: true }))
// Raised from the default 100kb — stage-update photos and invoice line
// items arrive as base64 JSON, not multipart, so the body can be a few MB.
app.use(express.json({ limit: '15mb' }))

app.get('/api/health', (req, res) => res.json({ status: 'ok' }))

app.use('/api/products', catalogRouter)
app.use('/api/cart', cartRouter)
app.use('/api/contact', contactRouter)
app.use('/api/newsletter', newsletterRouter)
app.use('/api/product-registration', productRegistrationRouter)
app.use('/api/testimonials', testimonialsRouter)
app.use('/api/orders', ordersRouter)
app.use('/api/builder', builderRouter)
app.use('/api/content', contentRouter)
app.use('/api/track', orderTrackRouter)
app.use('/api/game-scores', gameScoresRouter)
app.use('/api/admin', adminAuthRouter)
app.use('/api/admin/products', adminProductsRouter)
app.use('/api/admin/orders', adminOrdersRouter)
app.use('/api/admin/newsletter', adminNewsletterRouter)
app.use('/api/admin/invoices', adminInvoicesRouter)
app.use('/api/admin/uploads', adminUploadsRouter)
app.use('/api/admin/builder', adminBuilderRouter)
app.use('/api/admin/content', adminContentRouter)

app.use((req, res) => {
  res.status(404).json({ error: 'Not found' })
})

// Malformed JSON, oversized bodies and unexpected errors get a clean JSON reply — never a stack trace.
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  const status = err.status && err.status >= 400 && err.status < 600 ? err.status : 500
  if (status >= 500) console.error('[api]', err)
  res.status(status).json({ error: status < 500 ? 'Invalid request.' : 'Something went wrong on our side.' })
})

export default app
