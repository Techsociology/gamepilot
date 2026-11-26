import Database from 'better-sqlite3'
import { resolveDbPath } from './config'
import { HttpError } from './http'

const dbPath = resolveDbPath()
console.log('[db] Using database:', dbPath)

export const db = new Database(dbPath)
db.pragma('journal_mode = WAL')
db.pragma('busy_timeout = 5000')
db.pragma('synchronous = NORMAL')

const TABLES: Record<string, Record<string, string>> = {
  users: {
    id: 'TEXT PRIMARY KEY', name: 'TEXT', email: 'TEXT', phone: 'TEXT', password: 'TEXT',
    role: 'TEXT', tokenVersion: 'INTEGER NOT NULL DEFAULT 0', deletedAt: 'TEXT',
  },
  shop: {
    id: 'TEXT PRIMARY KEY', name: 'TEXT', address: 'TEXT', phone: 'TEXT', email: 'TEXT', logo: 'TEXT',
    customConsoleModels: 'TEXT', hiddenBuiltinConsoles: 'TEXT', consoleStorageMap: 'TEXT',
    customPlatforms: 'TEXT', modelPlatforms: 'TEXT',
    receiptLogo: 'TEXT', receiptTagline: 'TEXT', receiptFooter: 'TEXT', receiptConfig: 'TEXT',
  },
  requests: {
    id: 'TEXT PRIMARY KEY', customerId: 'TEXT', customerName: 'TEXT', customerPhone: 'TEXT',
    consoleModel: 'TEXT', type: 'TEXT', status: 'TEXT', games: 'TEXT', storageFree: 'INTEGER',
    issueDescription: 'TEXT', workDoneNote: 'TEXT', createdAt: 'TEXT', updatedAt: 'TEXT',
    consoleStorageGb: 'INTEGER', consoleType: 'TEXT', consoleInfoNote: 'TEXT', notes: 'TEXT', customerNote: 'TEXT',
  },
  products: {
    id: 'TEXT PRIMARY KEY', name: 'TEXT', description: 'TEXT',
    sizeGb: 'REAL', coverUrl: 'TEXT', gameType: 'TEXT',
    platforms: 'TEXT', sizeByPlatform: 'TEXT',
  },
  service_logs: {
    id: 'TEXT PRIMARY KEY', requestId: 'TEXT NOT NULL', note: 'TEXT',
    partsUsed: 'TEXT', createdAt: 'TEXT',
  },
  customer_notes: {
    customerId: 'TEXT PRIMARY KEY', note: 'TEXT', updatedAt: 'TEXT',
  },
  status_history: {
    id: 'TEXT PRIMARY KEY', requestId: 'TEXT NOT NULL', status: 'TEXT NOT NULL',
    changedAt: 'TEXT NOT NULL', note: 'TEXT', changedBy: 'TEXT',
  },
}

/** Add missing columns automatically; use migrations for other changes. Never edit released migrations. */
const MIGRATIONS: Array<() => void> = []
const SCHEMA_VERSION = 1 + MIGRATIONS.length

function addMissingColumns(): void {
  for (const [table, cols] of Object.entries(TABLES)) {
    const have = new Set((db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[]).map(c => c.name))
    for (const [col, ddl] of Object.entries(cols)) {
      if (!have.has(col)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${col} ${ddl}`)
    }
  }
}

export function initDb(): void {
  const current = db.pragma('user_version', { simple: true }) as number
  if (current > SCHEMA_VERSION) {
    throw new Error(
      `This database was written by a newer GamePilot (schema v${current}; this version understands up to v${SCHEMA_VERSION}). ` +
      'Update the app instead of opening the file with an older version.')
  }

  for (const [table, cols] of Object.entries(TABLES)) {
    const defs = Object.entries(cols).map(([c, ddl]) => `${c} ${ddl}`)
    db.exec(`CREATE TABLE IF NOT EXISTS ${table} (${defs.join(', ')})`)
  }
  addMissingColumns()
  db.transaction(() => {
    for (let v = Math.max(current, 1); v < SCHEMA_VERSION; v++) MIGRATIONS[v - 1]()
  })()

  // Deleted accounts can register again.
  db.exec(`
    CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email_active ON users (LOWER(email)) WHERE email IS NOT NULL AND deletedAt IS NULL;
    CREATE UNIQUE INDEX IF NOT EXISTS idx_users_phone_active ON users (phone) WHERE phone IS NOT NULL AND deletedAt IS NULL;
    CREATE INDEX IF NOT EXISTS idx_requests_created ON requests (createdAt);
    CREATE INDEX IF NOT EXISTS idx_requests_customer ON requests (customerId);
    CREATE INDEX IF NOT EXISTS idx_history_request ON status_history (requestId);
    CREATE INDEX IF NOT EXISTS idx_logs_request ON service_logs (requestId);`)
  db.pragma(`user_version = ${SCHEMA_VERSION}`)
}

export const getShop = (): any | undefined => db.prepare('SELECT * FROM shop LIMIT 1').get()

export function requireShop(): any {
  const shop = getShop()
  if (!shop) throw new HttpError(409, 'The shop has not been set up yet.', 'shop_not_ready')
  return shop
}

/** Update only provided fields. Null clears values. */
export function updateFields(table: string, idCol: string, idVal: string, values: Record<string, unknown>): number {
  const cols = Object.keys(values).filter(k => values[k] !== undefined)
  if (cols.length === 0) return 0
  const sql = `UPDATE ${table} SET ${cols.map(c => `${c} = ?`).join(', ')} WHERE ${idCol} = ?`
  return db.prepare(sql).run(...(cols.map(c => values[c]) as any[]), idVal).changes
}
