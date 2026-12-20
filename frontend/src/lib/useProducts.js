import { useEffect, useState } from 'react'

const API_BASE = import.meta.env.VITE_API_BASE || (import.meta.env.PROD ? '' : 'http://localhost:4000')

/** Live product catalog from the API (Supabase-backed) — reflects admin edits immediately. */
export function useProducts() {
  const [products, setProducts] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    fetch(`${API_BASE}/api/products`)
      .then((res) => res.json())
      .then((data) => setProducts(data.products || []))
      .catch((err) => setError(err.message || 'Failed to load products'))
  }, [])

  return { products, error }
}
