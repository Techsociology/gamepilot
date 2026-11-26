import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import { ALLOWED_ORIGIN, trustProxySetting } from './config'
import { errorHandler, HttpError } from './http'
import pkg from '../package.json'
import authRoutes from './routes/auth'
import shopRoutes from './routes/shop'
import requestRoutes from './routes/requests'
import customerRoutes from './routes/customers'
import productRoutes from './routes/products'
import backupRoutes from './routes/backup'

export function createApp() {
  const app = express()
  // Trust the proxy for the real client IP.
  app.set('trust proxy', trustProxySetting())

  app.use(helmet())
  app.use(cors(ALLOWED_ORIGIN ? { origin: ALLOWED_ORIGIN } : undefined))
  const json = express.json({ limit: '6mb' })
  app.use((req, res, next) => (req.path === '/api/backup/import' ? next() : json(req, res, next)))

  const api = express.Router()
  api.get('/health', (_req, res) => res.json({ ok: true, service: 'gamepilot-backend' }))
  api.get('/version', (_req, res) => res.json({ version: pkg.version }))
  api.use('/auth', authRoutes)
  api.use(shopRoutes)
  api.use(requestRoutes)
  api.use(customerRoutes)
  api.use(productRoutes)
  api.use(backupRoutes)
  api.use((_req, _res, next) => next(new HttpError(404, 'Not found.', 'not_found')))
  app.use('/api', api)

  app.use(errorHandler)
  return app
}
