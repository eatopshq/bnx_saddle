import { createHmac, timingSafeEqual } from 'node:crypto'

const secret = () => {
  const s = process.env.SESSION_SECRET
  if (!s) throw new Error('SESSION_SECRET is not set')
  return s
}

/** Unguessable per-order token, so customers can open their order page from an email link. */
export function trackToken(orderId) {
  return createHmac('sha256', secret()).update(`track:${orderId}`).digest('base64url').slice(0, 24)
}

export function verifyTrackToken(orderId, token) {
  if (typeof token !== 'string' || token.length !== 24) return false
  const expected = Buffer.from(trackToken(orderId))
  const given = Buffer.from(token)
  return expected.length === given.length && timingSafeEqual(expected, given)
}

export const siteUrl = () => (process.env.SITE_URL || 'https://bnx-one.vercel.app').replace(/\/$/, '')

export const trackUrl = (orderId) => `${siteUrl()}/order/${orderId}?t=${trackToken(orderId)}`
