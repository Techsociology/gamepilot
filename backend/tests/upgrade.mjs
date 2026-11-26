import Database from 'better-sqlite3'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { startServer } from './_harness.mjs'

// Old database without platform columns.
const { call, ok, finish, seed, dbFile } = await startServer('upgrade', process.env.UPGRADE_PORT || '4561', {}, f => {
  const d = new Database(f)
  d.exec(`CREATE TABLE products (id TEXT PRIMARY KEY, name TEXT, description TEXT, sizeGb REAL, coverUrl TEXT, gameType TEXT)`)
  d.prepare('INSERT INTO products (id, name, sizeGb) VALUES (?, ?, ?)').run('old1', 'Old Game', 42)
  d.close()
})
const { owner } = await seed()
let r = await call('/products', 'GET', null, owner.token)
ok('server starts on an old database', r.status === 200, String(r.status))
const old = Array.isArray(r.body) && r.body.find(p => p.id === 'old1')
ok('old rows survive and read with the new fields', old && old.sizeGb === 42 && Array.isArray(old.platforms) && old.platforms.length === 0, JSON.stringify(r.body))
r = await call('/products', 'POST', { name: 'New', platforms: ['PS5'], sizeByPlatform: { PS5: 9 } }, owner.token)
ok('the added columns accept data', r.status === 201 && r.body.platforms[0] === 'PS5', JSON.stringify(r.body))
const d = new Database(dbFile, { readonly: true })
const version = d.pragma('user_version', { simple: true })
d.close()
ok('the database is stamped with a schema version', version >= 1, String(version))

// Reject newer database versions.
const dir = mkdtempSync(join(tmpdir(), 'gp-newer-'))
const f = join(dir, 'newer.sqlite')
const n = new Database(f); n.pragma('user_version = 999'); n.close()
const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const run = spawnSync(process.execPath, ['dist/backend/src/index.js'], { cwd: root, encoding: 'utf8', timeout: 8000,
  env: { ...process.env, JWT_SECRET: 'x', DATABASE_URL: 'sqlite://' + f, PORT: '4562' } })
ok('a database from a newer version is refused', run.status === 1 && /newer GamePilot/.test(run.stderr), `${run.status} ${run.stderr.slice(0, 120)}`)
rmSync(dir, { recursive: true, force: true })
finish()
