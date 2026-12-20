// Variant options carry a USD price add-on. Legacy catalog rows encode it in the
// label ("+ Add matching tackset — $180"); parseOption lifts that into a number.

const LEGACY_PRICE_SUFFIX = /\s*[—–-]\s*\$\s*(\d+(?:\.\d+)?)\s*$/

export function parseOption(opt) {
  if (opt && typeof opt === 'object') {
    return { label: String(opt.label ?? '').trim(), price: Math.max(0, Number(opt.price) || 0) }
  }
  const str = String(opt ?? '')
  const m = str.match(LEGACY_PRICE_SUFFIX)
  if (m) return { label: str.replace(LEGACY_PRICE_SUFFIX, '').trim(), price: Number(m[1]) }
  return { label: str.trim(), price: 0 }
}

/** Raw DB variants → { variants: {field: [label]}, prices: {field: {label: price}} }. */
export function splitVariants(raw = {}, explicitPrices = {}) {
  const variants = {}
  const prices = {}
  for (const [field, options] of Object.entries(raw || {})) {
    const parsed = (Array.isArray(options) ? options : []).map(parseOption)
    variants[field] = parsed.map((o) => o.label)
    const fieldPrices = {}
    for (const o of parsed) {
      const explicit = explicitPrices?.[field]?.[o.label]
      const price = explicit !== undefined ? Math.max(0, Number(explicit) || 0) : o.price
      if (price > 0) fieldPrices[o.label] = price
    }
    if (Object.keys(fieldPrices).length) prices[field] = fieldPrices
  }
  return { variants, prices }
}

export function normalizeDefaults(defaults = {}) {
  return Object.fromEntries(Object.entries(defaults || {}).map(([f, v]) => [f, parseOption(v).label]))
}

/** Base price + the add-on for each selected option. */
export function computeTotal(basePrice, variantPrices = {}, selections = {}) {
  let total = Number(basePrice) || 0
  for (const [field, choice] of Object.entries(selections || {})) {
    total += Number(variantPrices?.[field]?.[choice]) || 0
  }
  return total
}
