import express, { Router } from 'express'
import { db, requireShop, updateFields } from '../db'
import { asyncHandler, HttpError, validate } from '../http'
import { BACKUP_FORMAT, BACKUP_VERSION, BackupSchema } from '../schemas'
import { authMiddleware, requireShopOwner } from '../auth'
import { snapshotBeforeImport } from '../backups'
import { logOut, productOut, requestOut, shopInputToColumns, shopOut } from '../serializers'

const router = Router()
router.use('/backup', authMiddleware, requireShopOwner)

router.get('/backup/export', (_req, res) => {
  const shop = requireShop()

  const backup = {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    shop: shopOut(shop),
    requests: db.prepare('SELECT * FROM requests ORDER BY createdAt DESC').all().map(requestOut),
    products: db.prepare('SELECT * FROM products').all().map(productOut),
    serviceLogs: db.prepare('SELECT * FROM service_logs').all().map(logOut),
    customerNotes: db.prepare('SELECT * FROM customer_notes').all(),
    statusHistory: db.prepare('SELECT * FROM status_history').all(),
  }
  res.setHeader('Content-Disposition', `attachment; filename="gamepilot-backup-${Date.now()}.json"`)
  res.json(backup)
})

// Separate 100 MB limit; owner access required.
router.post('/backup/import', express.json({ limit: '100mb' }), asyncHandler(async (req, res) => {
  if (req.body?.format !== BACKUP_FORMAT) throw new HttpError(400, 'Unrecognized backup format.', 'backup_format')
  const data = validate(BackupSchema, req.body) as any

  const requests: any[] = data.requests ?? []
  const knownIds = new Set(requests.map(r => r.id))
  const productIds = (data.products ?? []).map((p: any) => p.id)
  if (knownIds.size !== requests.length || new Set(productIds).size !== productIds.length)
    throw new HttpError(400, 'Backup has duplicate ids.', 'backup_duplicate_id')
  const orphan = [...(data.statusHistory ?? []), ...(data.serviceLogs ?? [])].find((x: any) => !knownIds.has(x.requestId))
  if (orphan) throw new HttpError(400, 'Backup is inconsistent: a history/log entry references a request that is not in the file.', 'backup_inconsistent')

  try { await snapshotBeforeImport() } catch (e: any) {
    console.error('[backup] pre-import snapshot failed:', e.message)
    throw new HttpError(500, 'Could not create a safety copy before restoring, so nothing was changed.', 'backup_safety_copy')
  }

  // Roll back everything if any step fails.
  const restore = db.transaction(() => {
    if (data.shop) updateFields('shop', 'id', requireShop().id, shopInputToColumns(data.shop))

    for (const table of ['service_logs', 'status_history', 'requests', 'products', 'customer_notes']) {
      db.prepare(`DELETE FROM ${table}`).run()
    }

    const insReq = db.prepare(
      `INSERT INTO requests
       (id, customerId, customerName, customerPhone, consoleModel, type, status, games, storageFree,
        issueDescription, workDoneNote, createdAt, updatedAt, consoleStorageGb, consoleType, consoleInfoNote, notes, customerNote)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    for (const r of requests) {
      insReq.run(
        r.id, r.customerId, r.customerName, r.customerPhone ?? null, r.consoleModel, r.type, r.status,
        r.games ? JSON.stringify(r.games) : null, r.storageFree ?? null, r.issueDescription ?? null, r.workDoneNote ?? null,
        r.createdAt, r.updatedAt, r.consoleStorageGb ?? null, r.consoleType ?? null, r.consoleInfoNote ?? null,
        r.notes ?? null, r.customerNote ?? null,
      )
    }

    const insProduct = db.prepare('INSERT INTO products (id, name, description, sizeGb, coverUrl, gameType, platforms, sizeByPlatform) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
    for (const p of data.products ?? []) {
      insProduct.run(p.id, p.name, p.description ?? '', p.sizeGb ?? null, p.coverUrl ?? null, p.gameType ?? null,
        JSON.stringify(p.platforms ?? []), JSON.stringify(p.sizeByPlatform ?? {}))
    }

    const insLog = db.prepare('INSERT INTO service_logs (id, requestId, note, partsUsed, createdAt) VALUES (?, ?, ?, ?, ?)')
    for (const l of data.serviceLogs ?? []) {
      insLog.run(l.id, l.requestId, l.note ?? '', JSON.stringify(l.partsUsed ?? []), l.createdAt ?? null)
    }

    const insHistory = db.prepare('INSERT INTO status_history (id, requestId, status, changedAt, note, changedBy) VALUES (?, ?, ?, ?, ?, ?)')
    for (const e of data.statusHistory ?? []) {
      insHistory.run(e.id, e.requestId, e.status, e.changedAt, e.note ?? null, e.changedBy ?? null)
    }

    const insNote = db.prepare('INSERT OR REPLACE INTO customer_notes (customerId, note, updatedAt) VALUES (?, ?, ?)')
    for (const n of data.customerNotes ?? []) insNote.run(n.customerId, n.note, n.updatedAt ?? null)
  })

  restore()
  res.json({
    success: true,
    restored: {
      requests: requests.length,
      products: (data.products ?? []).length,
      serviceLogs: (data.serviceLogs ?? []).length,
      customerNotes: (data.customerNotes ?? []).length,
    },
  })
}))

export default router
