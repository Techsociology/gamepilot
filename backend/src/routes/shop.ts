import { Router } from 'express'
import { randomUUID } from 'crypto'
import { db, getShop, requireShop, updateFields } from '../db'
import { asyncHandler, HttpError, validate } from '../http'
import { ShopSchema } from '../schemas'
import { authMiddleware, hashPassword, requireShopOwner } from '../auth'
import { shopInputToColumns, shopOut } from '../serializers'

const router = Router()

router.get('/shop', (_req, res) => {
  const shop = getShop()
  if (!shop) throw new HttpError(404, 'Shop not found.', 'shop_not_found')
  res.json(shopOut(shop))
})

router.patch('/shop', authMiddleware, requireShopOwner, (req, res) => {
  const cols = shopInputToColumns(validate(ShopSchema, req.body))
  if (Object.values(cols).every(v => v === undefined)) throw new HttpError(400, 'No fields to update.', 'no_fields')
  const shop = requireShop()
  updateFields('shop', 'id', shop.id, cols)
  res.json(shopOut(db.prepare('SELECT * FROM shop WHERE id = ?').get(shop.id)))
})

router.get('/shop/users', authMiddleware, requireShopOwner, (_req, res) => {
  const users = db.prepare(
    `SELECT u.id, u.name, u.email, u.phone, u.role,
            COUNT(r.id) AS requestCount, MAX(r.createdAt) AS lastRequestAt
     FROM users u
     LEFT JOIN requests r ON r.customerId = u.id
     WHERE u.role = 'customer' AND u.deletedAt IS NULL
     GROUP BY u.id
     ORDER BY lastRequestAt DESC`,
  ).all()
  res.json({ users })
})

const findActiveCustomer = (id: string) =>
  db.prepare(`SELECT * FROM users WHERE id = ? AND role = 'customer' AND deletedAt IS NULL LIMIT 1`).get(id) as any

router.post('/shop/users/:id/reset-password', authMiddleware, requireShopOwner, asyncHandler(async (req, res) => {
  const user = findActiveCustomer(String(req.params.id))
  if (!user) throw new HttpError(404, 'User not found.', 'user_not_found')
  const tempPassword = randomUUID().replace(/-/g, '').slice(0, 10)
  updateFields('users', 'id', user.id, { password: await hashPassword(tempPassword), tokenVersion: (user.tokenVersion ?? 0) + 1 })
  res.json({ success: true, tempPassword })
}))

router.delete('/shop/users/:id', authMiddleware, requireShopOwner, (req, res) => {
  const user = findActiveCustomer(String(req.params.id))
  if (!user) throw new HttpError(404, 'User not found.', 'user_not_found')
  updateFields('users', 'id', user.id, { deletedAt: new Date().toISOString(), tokenVersion: (user.tokenVersion ?? 0) + 1 })
  res.json({ success: true })
})

export default router
