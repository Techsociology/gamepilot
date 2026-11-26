import { BACKUP_VERSION } from '../../../shared/constants'
// Validate backups before restore; server checks again.

const STATUSES = ['pending', 'accepted', 'rejected', 'in_progress', 'ready', 'delivered']
const TYPES = ['game_install', 'repair']

interface BackupSummary { requests: number; products: number; history: number; exportedAt?: string }
type BackupCheck = { ok: true; summary: BackupSummary } | { ok: false; error: string }

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const validDate = (v: unknown) => typeof v === 'string' && !Number.isNaN(Date.parse(v))
const arr = (v: unknown): unknown[] | null => v === undefined ? [] : Array.isArray(v) ? v : null

export function validateBackup(data: unknown): BackupCheck {
  if (!isObj(data)) return { ok: false, error: 'File is not a backup (expected a JSON object).' }
  if (data.format !== 'gamepilot-shop-backup') return { ok: false, error: 'Not a GamePilot backup file.' }
  if (data.version !== undefined && (typeof data.version !== 'number' || data.version < 1 || data.version > BACKUP_VERSION))
    return { ok: false, error: `Unsupported backup version: ${String(data.version)}.` }

  const requests = arr(data.requests), products = arr(data.products)
  const history = arr(data.statusHistory), logs = arr(data.serviceLogs)
  if (!requests || !products || !history || !logs) return { ok: false, error: 'Backup is malformed: a list field is not a list.' }

  const ids = new Set<string>()
  for (const [i, r] of requests.entries()) {
    if (!isObj(r)) return { ok: false, error: `Request #${i + 1} is not an object.` }
    if (typeof r.id !== 'string' || !r.id) return { ok: false, error: `Request #${i + 1} has no id.` }
    if (ids.has(r.id)) return { ok: false, error: `Duplicate request id: ${r.id}.` }
    ids.add(r.id)
    if (typeof r.customerId !== 'string' || !r.customerId) return { ok: false, error: `Request ${r.id} has no customerId.` }
    if (!TYPES.includes(r.type as string)) return { ok: false, error: `Request ${r.id} has an invalid type.` }
    if (!STATUSES.includes(r.status as string)) return { ok: false, error: `Request ${r.id} has an invalid status: ${String(r.status)}.` }
    if (!validDate(r.createdAt) || !validDate(r.updatedAt)) return { ok: false, error: `Request ${r.id} has an invalid date.` }
  }
  for (const [i, h] of history.entries()) {
    if (!isObj(h) || typeof h.requestId !== 'string' || !ids.has(h.requestId))
      return { ok: false, error: `Status history entry #${i + 1} points at a request that is not in the file.` }
    if (!STATUSES.includes(h.status as string) || !validDate(h.changedAt))
      return { ok: false, error: `Status history entry #${i + 1} is invalid.` }
  }
  for (const [i, l] of logs.entries()) {
    if (!isObj(l) || typeof l.requestId !== 'string' || !ids.has(l.requestId))
      return { ok: false, error: `Service log #${i + 1} points at a request that is not in the file.` }
  }
  return {
    ok: true,
    summary: {
      requests: requests.length, products: products.length, history: history.length,
      exportedAt: typeof data.exportedAt === 'string' ? data.exportedAt : undefined,
    },
  }
}
