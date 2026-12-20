// The DB (Postgres/Supabase) uses snake_case columns; the frontend (built
// against the original products.json) expects camelCase fields. Map at the
// API boundary so the frontend never has to change.

import { splitVariants, normalizeDefaults } from './pricing.js'

export function dbToApi(row) {
  if (!row) return row
  const { variants, prices } = splitVariants(row.variants, row.variant_prices)
  return {
    sku: row.sku,
    name: row.name,
    type: row.type,
    discipline: row.discipline || undefined,
    category: row.category || undefined,
    family: row.family,
    price: Number(row.price),
    stockStatus: row.stock_status,
    leadTime: row.lead_time,
    quickSpec: row.quick_spec,
    photoLabel: row.photo_label,
    photoSrc: row.photo_src || undefined,
    galleryLabels: row.gallery_labels || [],
    galleryImages: row.gallery_images && row.gallery_images.length ? row.gallery_images : undefined,
    builderPlate: row.builder_plate || {},
    variants,
    variantPrices: prices,
    defaultVariants: normalizeDefaults(row.default_variants),
    popular: row.popular || undefined,
    hidden: row.hidden || undefined,
    discountRibbon: row.discount_ribbon || undefined,
  }
}

export function apiToDb(body) {
  const { variants, prices } = splitVariants(body.variants, body.variantPrices)
  return {
    sku: body.sku,
    name: body.name,
    type: body.type,
    discipline: body.discipline || null,
    category: body.category || null,
    family: body.family || null,
    price: body.price,
    stock_status: body.stockStatus,
    lead_time: body.leadTime || null,
    quick_spec: body.quickSpec || null,
    photo_label: body.photoLabel || null,
    photo_src: body.photoSrc || null,
    gallery_labels: body.galleryLabels || [],
    gallery_images: body.galleryImages || [],
    builder_plate: body.builderPlate || {},
    variants,
    variant_prices: prices,
    default_variants: normalizeDefaults(body.defaultVariants),
    popular: !!body.popular,
    hidden: !!body.hidden,
    discount_ribbon: body.discountRibbon || null,
  }
}
