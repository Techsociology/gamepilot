import { Router } from 'express'
import { randomUUID } from 'crypto'
import { db, updateFields } from '../db'
import { HttpError, validate } from '../http'
import { ProductSchema } from '../schemas'
import { productOut } from '../serializers'
import { authMiddleware, requireShopOwner } from '../auth'

const router = Router()
router.use('/products', authMiddleware)

function findProduct(req: any): any {
  const row = db.prepare('SELECT * FROM products WHERE id = ?').get(String(req.params.id))
  if (!row) throw new HttpError(404, 'Product not found.', 'product_not_found')
  return row
}

router.get('/products', (_req, res) => {
  res.json(db.prepare('SELECT * FROM products').all().map(productOut))
})

router.post('/products', requireShopOwner, (req, res) => {
  const body = validate(ProductSchema, req.body)
  const id = randomUUID()
  db.prepare('INSERT INTO products (id, name, description, sizeGb, coverUrl, gameType, platforms, sizeByPlatform) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
    .run(id, body.name, body.description ?? '', body.sizeGb ?? null, body.coverUrl ?? null, body.gameType ?? null,
      JSON.stringify(body.platforms ?? []), JSON.stringify(body.sizeByPlatform ?? {}))
  res.status(201).json(productOut(db.prepare('SELECT * FROM products WHERE id = ?').get(id)))
})

router.patch('/products/:id', requireShopOwner, (req, res) => {
  const body = validate(ProductSchema.partial(), req.body)
  const row = findProduct(req)
  updateFields('products', 'id', row.id, {
    name: body.name, description: body.description,
    sizeGb: body.sizeGb, coverUrl: body.coverUrl, gameType: body.gameType,
    platforms: body.platforms === undefined ? undefined : JSON.stringify(body.platforms ?? []),
    sizeByPlatform: body.sizeByPlatform === undefined ? undefined : JSON.stringify(body.sizeByPlatform ?? {}),
  })
  res.json(productOut(db.prepare('SELECT * FROM products WHERE id = ?').get(row.id)))
})

router.delete('/products/:id', requireShopOwner, (req, res) => {
  const row = findProduct(req)
  db.prepare('DELETE FROM products WHERE id = ?').run(row.id)
  res.json({ success: true })
})

export default router
