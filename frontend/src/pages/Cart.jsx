import { useEffect, useState } from 'react'
import { Header, Footer, Button, ImageSlot } from '../components/index.js'
import { getCart, updateQty, removeItem, cartSubtotal } from '../lib/cartStore.js'
import './Cart.css'

function variantSummary(variant) {
  try {
    return Object.entries(JSON.parse(variant)).map(([field, option]) => `${field}: ${option}`).join(' · ')
  } catch {
    return ''
  }
}

export default function Cart() {
  const [cart, setCart] = useState([])

  useEffect(() => {
    const refresh = () => setCart(getCart())
    refresh()
    window.addEventListener('bnx-cart-updated', refresh)
    return () => window.removeEventListener('bnx-cart-updated', refresh)
  }, [])

  const subtotal = cartSubtotal(cart)

  return (
    <div className="bnx-page">
      <Header />

      <section className="bnx-cart container">
        <h1 className="bnx-cart__title">Your cart</h1>

        {cart.length === 0 ? (
          <div className="bnx-cart__empty">
            <p>Your cart is empty.</p>
            <Button to="/saddles">Browse saddles</Button>
          </div>
        ) : (
          <>
            <div className="bnx-cart__lines">
              {cart.map((item) => (
                <div className="bnx-cart__line" key={`${item.sku}-${item.variant}`}>
                  <div className="bnx-cart__line-photo">
                    <ImageSlot id={`cart-${item.sku}`} label={item.name} shape="rect" />
                  </div>
                  <div className="bnx-cart__line-info">
                    <div className="bnx-cart__line-sku">{item.sku}</div>
                    <div className="bnx-cart__line-name">{item.name}</div>
                    {variantSummary(item.variant) && (
                      <div className="bnx-cart__line-variant">{variantSummary(item.variant)}</div>
                    )}
                    <div className="bnx-cart__line-price">${item.price.toFixed(2)}</div>
                  </div>
                  <div className="bnx-cart__line-qty">
                    <button
                      onClick={() => updateQty(item.sku, item.variant, item.qty - 1)}
                      aria-label={`Decrease quantity of ${item.name}`}
                    >
                      &ndash;
                    </button>
                    <div aria-live="polite">{item.qty}</div>
                    <button
                      onClick={() => updateQty(item.sku, item.variant, item.qty + 1)}
                      aria-label={`Increase quantity of ${item.name}`}
                    >
                      +
                    </button>
                  </div>
                  <div className="bnx-cart__line-total">${(item.qty * item.price).toFixed(2)}</div>
                  <button
                    className="bnx-cart__line-remove"
                    onClick={() => removeItem(item.sku, item.variant)}
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>

            <div className="bnx-cart__summary-row">
              <div className="bnx-cart__summary">
                <div className="bnx-cart__summary-line">
                  <span>Subtotal</span>
                  <span className="bnx-cart__summary-value">${subtotal.toFixed(2)}</span>
                </div>
                <div className="bnx-cart__summary-note">Shipping is calculated at checkout. For payment plans, email us.</div>
                <Button className="bnx-cart__checkout">Checkout</Button>
                <Button to="/saddles" variant="link" className="bnx-cart__continue">Continue shopping</Button>
              </div>
            </div>
          </>
        )}
      </section>

      <Footer />
    </div>
  )
}
