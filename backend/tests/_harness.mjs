// Starts a test server with a temporary database.
import { spawn } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const backendRoot = join(dirname(fileURLToPath(import.meta.url)), '..')

export async function startServer(name, port, env = {}, prepare) {
  const dir = mkdtempSync(join(tmpdir(), `gp-${name}-`))
  const dbFile = join(dir, `${name}.sqlite`)
  if (prepare) prepare(dbFile)
  const server = spawn(process.execPath, ['dist/backend/src/index.js'], {
    cwd: backendRoot,
    env: { ...process.env, JWT_SECRET: `${name}-test-secret`, DATABASE_URL: 'sqlite://' + dbFile, PORT: String(port), BACKUP_DIR: join(dir, 'backups'), ...env },
    stdio: ['ignore', 'ignore', 'inherit'],
  })
  const stop = () => { server.kill(); try { rmSync(dir, { recursive: true, force: true }) } catch {} }
  process.on('exit', stop)

  const B = `http://localhost:${port}/api`
  for (let i = 0; i < 60; i++) {
    try { await fetch(`${B}/version`); break } catch { await new Promise(r => setTimeout(r, 200)) }
  }

  let pass = 0, fail = 0
  const ok = (label, cond, extra = '') => {
    cond ? pass++ : fail++
    console.log((cond ? 'PASS ' : 'FAIL ') + label + (cond ? '' : '  ' + extra))
  }
  // Fake the client IP using X-Forwarded-For.
  const call = async (path, method = 'GET', body, token, ip) => {
    const r = await fetch(B + path, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: 'Bearer ' + token } : {}),
        ...(ip ? { 'X-Forwarded-For': ip } : {}),
      },
      body: body === undefined || body === null ? undefined : JSON.stringify(body),
    })
    const text = await r.text()
    let json = null; try { json = JSON.parse(text) } catch { json = text }
    return { status: r.status, body: json }
  }
  const finish = () => { console.log(`\n${pass} passed, ${fail} failed`); stop(); process.exit(fail ? 1 : 0) }

  const seed = async ({ ownerName = 'Test Owner', customerName = 'Test Customer' } = {}) => {
    const setup = await call('/auth/setup', 'POST', { name: ownerName, email: 'owner@gamepilot.test', password: 'owner123', shopName: 'Test Shop' })
    const reg = await call('/auth/register', 'POST', { name: customerName, email: 'customer@gamepilot.test', password: 'password123' })
    return { owner: setup.body, customer: reg.body, setupStatus: setup.status }
  }
  return { call, ok, finish, seed, dbFile, B, backupDir: join(dir, 'backups') }
}
