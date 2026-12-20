import { useEffect, useState } from 'react'
import { getCart, cartCount } from '../lib/cartStore.js'

export function useCartCount() {
  const [count, setCount] = useState(0)

  useEffect(() => {
    const update = () => setCount(cartCount(getCart()))
    update()
    window.addEventListener('bnx-cart-updated', update)
    return () => window.removeEventListener('bnx-cart-updated', update)
  }, [])

  return count
}
