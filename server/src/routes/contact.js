import { Router } from 'express'
import { randomUUID } from 'node:crypto'

const router = Router()

const messages = []

router.post('/', (req, res) => {
  const { name, email, message } = req.body || {}
  if (!name || !email || !message) {
    return res.status(400).json({ error: 'name, email, and message are required' })
  }
  const entry = {
    id: randomUUID(),
    receivedAt: new Date().toISOString(),
    status: 'received',
    name,
    email,
    message,
  }
  messages.push(entry)
  res.status(201).json({ message: entry })
})

export default router
