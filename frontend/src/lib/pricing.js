// Variant option price add-ons (USD). product.variantPrices = { field: { optionLabel: price } }.

export const formatMoney = (n) => `$${Number(n).toFixed(Number.isInteger(Number(n)) ? 0 : 2)}`

export const optionPrice = (product, field, option) => Number(product?.variantPrices?.[field]?.[option]) || 0

/** Selected options that add to the price: [{ field, option, price }]. */
export function priceBreakdown(product, selections = {}) {
  return Object.entries(selections)
    .map(([field, option]) => ({ field, option, price: optionPrice(product, field, option) }))
    .filter((row) => row.price > 0)
}

export function totalPrice(product, selections = {}) {
  return priceBreakdown(product, selections).reduce((sum, row) => sum + row.price, Number(product?.price) || 0)
}

/** "+$180" for an add-on, "Included" when the option is free and the field has priced siblings. */
export function optionPriceLabel(product, field, option) {
  const price = optionPrice(product, field, option)
  if (price > 0) return `+${formatMoney(price)}`
  const siblings = product?.variantPrices?.[field]
  return siblings && Object.keys(siblings).length ? 'Included' : ''
}
