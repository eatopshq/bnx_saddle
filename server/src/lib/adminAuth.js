import { createHmac, timingSafeEqual } from 'node:crypto'
import { parseCookie, stringifySetCookie } from 'cookie'

const COOKIE_NAME = 'bnx_admin_session'
const SESSION_TTL_MS = 12 * 60 * 60 * 1000 // 12 hours

function getSecret() {
  const secret = process.env.SESSION_SECRET
  if (!secret) throw new Error('SESSION_SECRET is not set')
  return secret
}

function sign(value) {
  return createHmac('sha256', getSecret()).update(value).digest('base64url')
}

function makeToken() {
  const expires = Date.now() + SESSION_TTL_MS
  const payload = String(expires)
  return `${payload}.${sign(payload)}`
}

function verifyToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return false
  const [payload, signature] = token.split('.')
  const expected = sign(payload)
  const a = Buffer.from(signature)
  const b = Buffer.from(expected)
  if (a.length !== b.length || !timingSafeEqual(a, b)) return false
  return Number(payload) > Date.now()
}

export function login(req, res) {
  const { password } = req.body || {}
  const adminPassword = process.env.ADMIN_PASSWORD
  if (!adminPassword) {
    return res.status(503).json({ error: 'Admin login not configured (missing ADMIN_PASSWORD)' })
  }
  if (typeof password !== 'string' || password.length !== adminPassword.length) {
    return res.status(401).json({ error: 'Incorrect password' })
  }
  const ok = timingSafeEqual(Buffer.from(password), Buffer.from(adminPassword))
  if (!ok) return res.status(401).json({ error: 'Incorrect password' })

  const token = makeToken()
  res.setHeader(
    'Set-Cookie',
    stringifySetCookie({
      name: COOKIE_NAME,
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: SESSION_TTL_MS / 1000,
    }),
  )
  res.json({ ok: true })
}

export function logout(req, res) {
  res.setHeader(
    'Set-Cookie',
    stringifySetCookie({ name: COOKIE_NAME, value: '', httpOnly: true, path: '/', maxAge: 0 }),
  )
  res.json({ ok: true })
}

export function sessionStatus(req, res) {
  const cookies = parseCookie(req.headers.cookie || '')
  res.json({ authenticated: verifyToken(cookies[COOKIE_NAME]) })
}

export function requireAdmin(req, res, next) {
  const cookies = parseCookie(req.headers.cookie || '')
  if (!verifyToken(cookies[COOKIE_NAME])) {
    return res.status(401).json({ error: 'Not authenticated' })
  }
  next()
}
