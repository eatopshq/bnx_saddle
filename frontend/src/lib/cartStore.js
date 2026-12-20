const KEY = 'bnx_cart'

export function getCart() {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '[]')
  } catch {
    return []
  }
}

function saveCart(items) {
  localStorage.setItem(KEY, JSON.stringify(items))
  window.dispatchEvent(new Event('bnx-cart-updated'))
}

export function addToCart(item) {
  const cart = getCart()
  const existing = cart.find((i) => i.sku === item.sku && i.variant === item.variant)
  if (existing) existing.qty += item.qty
  else cart.push(item)
  saveCart(cart)
  return cart
}

export function updateQty(sku, variant, qty) {
  const cart = getCart().map((i) =>
    i.sku === sku && i.variant === variant ? { ...i, qty: Math.max(1, qty) } : i,
  )
  saveCart(cart)
  return cart
}

export function removeItem(sku, variant) {
  const cart = getCart().filter((i) => !(i.sku === sku && i.variant === variant))
  saveCart(cart)
  return cart
}

export function cartCount(cart) {
  return cart.reduce((n, i) => n + i.qty, 0)
}

export function cartSubtotal(cart) {
  return cart.reduce((n, i) => n + i.qty * i.price, 0)
}
