import { Router } from 'express'
import { randomUUID } from 'node:crypto'

const router = Router()

// In-memory only — real persistence (Redis/DB session) comes later.
const carts = new Map()

function getCartId(req) {
  return req.get('x-cart-id') || req.body?.cartId
}

function getOrCreateCart(cartId) {
  if (!cartId || !carts.has(cartId)) {
    const id = cartId || randomUUID()
    carts.set(id, { id, items: [] })
    return carts.get(id)
  }
  return carts.get(cartId)
}

const cartCount = (cart) => cart.items.reduce((n, i) => n + i.qty, 0)
const cartSubtotal = (cart) => cart.items.reduce((n, i) => n + i.qty * i.price, 0)

function serialize(cart) {
  return { ...cart, count: cartCount(cart), subtotal: cartSubtotal(cart) }
}

router.get('/:cartId', (req, res) => {
  const cart = carts.get(req.params.cartId)
  if (!cart) return res.status(404).json({ error: 'Cart not found' })
  res.json({ cart: serialize(cart) })
})

router.post('/items', (req, res) => {
  const { sku, name, price, qty, variant } = req.body || {}
  if (!sku || !price || !qty) {
    return res.status(400).json({ error: 'sku, price, and qty are required' })
  }
  const cart = getOrCreateCart(getCartId(req))
  const existing = cart.items.find((i) => i.sku === sku && i.variant === variant)
  if (existing) existing.qty += qty
  else cart.items.push({ sku, name, price, qty, variant: variant || 'default' })
  res.status(201).json({ cart: serialize(cart) })
})

router.patch('/items/:sku', (req, res) => {
  const cart = carts.get(getCartId(req))
  if (!cart) return res.status(404).json({ error: 'Cart not found' })
  const { qty, variant } = req.body || {}
  const item = cart.items.find((i) => i.sku === req.params.sku && i.variant === (variant || 'default'))
  if (!item) return res.status(404).json({ error: 'Item not found in cart' })
  item.qty = Math.max(1, qty)
  res.json({ cart: serialize(cart) })
})

router.delete('/items/:sku', (req, res) => {
  const cart = carts.get(getCartId(req))
  if (!cart) return res.status(404).json({ error: 'Cart not found' })
  const variant = req.query.variant || 'default'
  cart.items = cart.items.filter((i) => !(i.sku === req.params.sku && i.variant === variant))
  res.json({ cart: serialize(cart) })
})

export default router
