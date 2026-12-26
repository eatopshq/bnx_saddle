import { Router } from 'express'
import { getBuilderConfig } from '../lib/builderStore.js'

const router = Router()

router.get('/config', async (req, res) => {
  // Short cache: price edits made in the admin should reach customers within a minute.
  res.set('Cache-Control', 'public, max-age=30')
  res.json(await getBuilderConfig())
})

export default router
