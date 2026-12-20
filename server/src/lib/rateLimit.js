// Small in-memory limiter. Serverless instances don't share memory, so this is
// best-effort spam protection (it stops floods from a single warm instance).
export function rateLimit({ windowMs, max, message = 'Too many requests — please try again later.' }) {
  const hits = new Map()
  return (req, res, next) => {
    const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown').split(',')[0].trim()
    const now = Date.now()
    const entry = hits.get(ip)
    if (!entry || now > entry.reset) {
      hits.set(ip, { count: 1, reset: now + windowMs })
    } else {
      entry.count += 1
      if (entry.count > max) return res.status(429).json({ error: message })
    }
    if (hits.size > 5000) for (const [k, v] of hits) if (now > v.reset) hits.delete(k)
    next()
  }
}
