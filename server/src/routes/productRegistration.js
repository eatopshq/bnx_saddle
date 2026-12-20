import { Router } from 'express'
import { randomUUID } from 'node:crypto'

const router = Router()

const registrations = []

router.post('/', (req, res) => {
  const { sku, email } = req.body || {}
  if (!sku || !email) {
    return res.status(400).json({ error: 'sku and email are required' })
  }
  const registration = {
    id: randomUUID(),
    receivedAt: new Date().toISOString(),
    status: 'registered',
    sku,
    email,
  }
  registrations.push(registration)
  res.status(201).json({ registration })
})

export default router
