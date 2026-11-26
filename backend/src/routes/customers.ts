import { Router } from 'express'
import { db } from '../db'
import { authMiddleware, requireShopOwner } from '../auth'
import { HttpError } from '../http'
import { requestOut } from '../serializers'

const router = Router()
router.use('/customers', authMiddleware, requireShopOwner)

router.get('/customers/:customerId/history', (req, res) => {
  const rows = db.prepare('SELECT * FROM requests WHERE customerId = ? ORDER BY createdAt DESC').all(req.params.customerId)
  res.json(rows.map(requestOut))
})

router.get('/customers/:customerId/note', (req, res) => {
  res.json(db.prepare('SELECT * FROM customer_notes WHERE customerId = ?').get(req.params.customerId) ?? null)
})

router.put('/customers/:customerId/note', (req, res) => {
  if (!db.prepare(`SELECT 1 FROM users WHERE id = ? AND role = 'customer' AND deletedAt IS NULL`).get(req.params.customerId)) throw new HttpError(404, 'Customer not found.', 'customer_not_found')
  const note = String(req.body?.note ?? '').slice(0, 2000)
  const now = new Date().toISOString()
  db.prepare(
    `INSERT INTO customer_notes (customerId, note, updatedAt) VALUES (?, ?, ?)
     ON CONFLICT (customerId) DO UPDATE SET note = excluded.note, updatedAt = excluded.updatedAt`,
  ).run(req.params.customerId, note, now)
  res.json({ customerId: req.params.customerId, note, updatedAt: now })
})

export default router
