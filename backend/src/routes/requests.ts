import { Router } from 'express'
import { randomUUID } from 'crypto'
import { db, requireShop, updateFields } from '../db'
import { HttpError, validate } from '../http'
import { RequestCreateSchema, RequestPatchSchema, ServiceLogSchema, StatusSchema } from '../schemas'
import { authMiddleware, canEditRequest, canViewRequest, requireShopOwner } from '../auth'
import { logOut, requestOut } from '../serializers'

const router = Router()
router.use('/requests', authMiddleware)

function loadRequest(id: string): any {
  const row = db.prepare('SELECT * FROM requests WHERE id = ?').get(id)
  if (!row) throw new HttpError(404, 'Not found.', 'not_found')
  return row
}
const viewable = (req: any) => {
  const row = loadRequest(String(req.params.id))
  if (!canViewRequest(req.user, row)) throw new HttpError(403, 'Access denied.', 'access_denied')
  return row
}
const editable = (req: any) => {
  const row = loadRequest(String(req.params.id))
  if (!canEditRequest(req.user)) throw new HttpError(403, 'Access denied.', 'access_denied')
  return row
}

router.get('/requests', (req, res) => {
  const user = req.user!
  const rows = user.role === 'customer'
    ? db.prepare('SELECT * FROM requests WHERE customerId = ? ORDER BY createdAt DESC').all(user.id)
    : db.prepare('SELECT * FROM requests ORDER BY createdAt DESC').all()
  res.json(rows.map(requestOut))
})

router.get('/requests/:id', (req, res) => res.json(requestOut(viewable(req))))

router.post('/requests', (req, res) => {
  const body = validate(RequestCreateSchema, req.body)
  if (body.type === 'game_install' && !(body.games && body.games.length > 0))
    throw new HttpError(400, 'Pick at least one game to install.', 'games_required')
  const user = req.user!
  requireShop()

  const profile = db.prepare('SELECT phone, name FROM users WHERE id = ?').get(user.id) as { phone: string | null; name: string | null } | undefined
  const customerName = profile?.name ?? ''
  const customerPhone = profile?.phone ?? null
  const id = randomUUID()
  const now = new Date().toISOString()

  db.transaction(() => {
    db.prepare(
      `INSERT INTO requests
       (id, customerId, customerName, customerPhone, consoleModel, type, status, games,
        storageFree, issueDescription, customerNote, createdAt, updatedAt,
        consoleStorageGb, consoleType, consoleInfoNote)
       VALUES (?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      id, user.id, customerName, customerPhone, body.consoleModel, body.type,
      body.games ? JSON.stringify(body.games) : null,
      body.storageFree ?? null, body.issueDescription ?? null, body.customerNote ?? null, now, now,
      body.consoleStorageGb ?? null, body.consoleType ?? null, body.consoleInfoNote ?? null,
    )
    db.prepare('INSERT INTO status_history (id, requestId, status, changedAt, changedBy) VALUES (?, ?, ?, ?, ?)')
      .run(randomUUID(), id, 'pending', now, customerName || null)
  })()

  res.status(201).json({
    id, customerId: user.id, customerName, customerPhone,
    ...body, status: 'pending', createdAt: now, updatedAt: now,
  })
})

router.patch('/requests/:id/status', requireShopOwner, (req, res) => {
  const body = validate(StatusSchema, req.body)
  const row = editable(req)
  if (row.status === body.status) throw new HttpError(409, 'The request already has that status.', 'status_unchanged')
  const now = new Date().toISOString()
  const owner = db.prepare('SELECT name FROM users WHERE id = ?').get(req.user!.id) as { name: string | null } | undefined
  db.transaction(() => {
    db.prepare('UPDATE requests SET status = ?, updatedAt = ? WHERE id = ?').run(body.status, now, row.id)
    db.prepare('INSERT INTO status_history (id, requestId, status, changedAt, note, changedBy) VALUES (?, ?, ?, ?, ?, ?)')
      .run(randomUUID(), row.id, body.status, now, body.note ?? null, owner?.name ?? null)
  })()
  res.json(requestOut(loadRequest(row.id)))
})

router.patch('/requests/:id', requireShopOwner, (req, res) => {
  const body = validate(RequestPatchSchema, req.body)
  const row = editable(req)
  updateFields('requests', 'id', row.id, { notes: body.notes, workDoneNote: body.workDoneNote, updatedAt: new Date().toISOString() })
  res.json(requestOut(loadRequest(row.id)))
})

router.get('/requests/:id/status-history', (req, res) => {
  const row = viewable(req)
  res.json(db.prepare('SELECT * FROM status_history WHERE requestId = ? ORDER BY changedAt ASC').all(row.id))
})

router.get('/requests/:id/service-logs', (req, res) => {
  const row = viewable(req)
  res.json(db.prepare('SELECT * FROM service_logs WHERE requestId = ? ORDER BY createdAt ASC').all(row.id).map(logOut))
})

router.post('/requests/:id/service-logs', requireShopOwner, (req, res) => {
  const body = validate(ServiceLogSchema, req.body)
  const row = editable(req)
  const id = randomUUID()
  const now = new Date().toISOString()
  const note = body.note ?? ''
  const partsUsed = body.partsUsed ?? []
  db.prepare('INSERT INTO service_logs (id, requestId, note, partsUsed, createdAt) VALUES (?, ?, ?, ?, ?)')
    .run(id, row.id, note, JSON.stringify(partsUsed), now)
  res.json({ id, requestId: row.id, note, partsUsed, createdAt: now })
})

export default router
