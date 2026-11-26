import { mkdirSync, readdirSync, statSync, unlinkSync } from 'fs'
import { join } from 'path'
import { db } from './db'
import { BACKUP_DIR, BACKUP_ENABLED, BACKUP_INTERVAL_HOURS, BACKUP_KEEP } from './config'

// Full SQLite backups, including accounts.
const AUTO = 'auto-'
const PRE_IMPORT = 'pre-import-'
const PRE_IMPORT_KEEP = 5

const stamp = () => new Date().toISOString().replace(/[:.]/g, '-').replace('T', '_').slice(0, 23)
const listFiles = (prefix: string) =>
  readdirSync(BACKUP_DIR).filter(f => f.startsWith(prefix) && f.endsWith('.sqlite')).sort()

async function snapshot(prefix: string): Promise<string> {
  mkdirSync(BACKUP_DIR, { recursive: true })
  const file = join(BACKUP_DIR, `${prefix}${stamp()}.sqlite`)
  await db.backup(file)
  return file
}

function prune(prefix: string, keep: number) {
  const files = listFiles(prefix)
  for (const f of files.slice(0, Math.max(0, files.length - keep))) {
    try { unlinkSync(join(BACKUP_DIR, f)) } catch (e: any) { console.warn(`[backup] could not delete ${f}: ${e.message}`) }
  }
}

/** Back up before every restore. */
export async function snapshotBeforeImport(): Promise<string> {
  const file = await snapshot(PRE_IMPORT)
  prune(PRE_IMPORT, PRE_IMPORT_KEEP)
  return file
}

export function startBackupScheduler(): void {
  if (!BACKUP_ENABLED) return
  const intervalMs = BACKUP_INTERVAL_HOURS * 3_600_000

  const run = async () => {
    try {
      const files = (() => { try { return listFiles(AUTO) } catch { return [] } })()
      const newest = files.length ? statSync(join(BACKUP_DIR, files[files.length - 1])).mtimeMs : 0
      if (Date.now() - newest < intervalMs) return
      const file = await snapshot(AUTO)
      prune(AUTO, BACKUP_KEEP)
      console.log(`[backup] saved ${file}`)
    } catch (e: any) {
      console.error(`[backup] FAILED: ${e.message}`)
    }
  }

  console.log(`[backup] automatic backups ON: every ${BACKUP_INTERVAL_HOURS} h, keeping ${BACKUP_KEEP}, in ${BACKUP_DIR}`)
  void run()
  setInterval(run, Math.min(intervalMs, 3_600_000)).unref()
}
