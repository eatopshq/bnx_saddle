// Shared helpers for how a product is summarized on a card.

/** "12"–16"" from a variants.Size array, or undefined if there's no size variant. */
export function seatRangeFor(product) {
  const sizes = product?.variants?.Size
  if (!Array.isArray(sizes) || sizes.length === 0) return undefined
  if (sizes.length === 1) return sizes[0]
  return `${sizes[0]}–${sizes[sizes.length - 1]}`
}

/** Second gallery image (for a hover swap), if one exists beyond the main photo. */
export function secondPhotoFor(product) {
  const gallery = product?.galleryImages
  if (!Array.isArray(gallery) || gallery.length < 2) return undefined
  return gallery.find((src) => src && src !== product.photoSrc) || gallery[1]
}
