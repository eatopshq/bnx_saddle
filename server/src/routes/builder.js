import { Router } from 'express'
import { builderConfig } from '../data/builderConfig.js'

const router = Router()

router.get('/config', (req, res) => {
  res.set('Cache-Control', 'public, max-age=300')
  res.json(builderConfig)
})

export default router
