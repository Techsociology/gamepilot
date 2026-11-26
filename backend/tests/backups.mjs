import Database from 'better-sqlite3'
import { existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { startServer } from './_harness.mjs'

const sleep = ms => new Promise(r => setTimeout(r, ms))
const files = (dir, prefix) => (existsSync(dir) ? readdirSync(dir).filter(f => f.startsWith(prefix)) : [])

const on = await startServer('bk-on', process.env.BK_PORT || '4559', { BACKUP_ENABLED: 'true', BACKUP_INTERVAL_HOURS: '0.0003', BACKUP_KEEP: '2' })
const { owner } = await on.seed()
await sleep(6000)
const auto = files(on.backupDir, 'auto-')
on.ok('scheduled backups are created and pruned to BACKUP_KEEP', auto.length === 2, JSON.stringify(auto))
const newest = new Database(join(on.backupDir, auto.sort().at(-1)), { readonly: true })
const owners = newest.prepare("SELECT COUNT(*) n FROM users WHERE role = 'shop_owner'").get().n
const shopRows = newest.prepare('SELECT COUNT(*) n FROM shop').get().n
newest.close()
on.ok('a scheduled backup is a complete, openable database copy', owners === 1 && shopRows === 1, `owners=${owners} shops=${shopRows}`)

const exp = (await on.call('/backup/export', 'GET', null, owner.token)).body
for (let i = 0; i < 7; i++) await on.call('/backup/import', 'POST', exp, owner.token)
on.ok('every restore keeps a safety copy (newest 5 kept)', files(on.backupDir, 'pre-import-').length === 5, String(files(on.backupDir, 'pre-import-').length))

const off = await startServer('bk-off', process.env.BK_PORT2 || '4560')
const o2 = await off.seed()
await sleep(2500)
on.ok('scheduled backups are OFF by default', files(off.backupDir, 'auto-').length === 0)
await off.call('/backup/import', 'POST', (await off.call('/backup/export', 'GET', null, o2.owner.token)).body, o2.owner.token)
on.ok('restore still takes a safety copy when scheduling is off', files(off.backupDir, 'pre-import-').length === 1)

on.finish()
