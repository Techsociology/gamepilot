import { spawnSync } from 'node:child_process'
import { startServer } from './_harness.mjs'
const { call, ok, finish, seed, dbFile } = await startServer('bugfix', process.env.BUGFIX_PORT || '4558')
const { owner, customer } = await seed()
const O = owner.token, C = customer.token
const dataUri = 'data:image/png;base64,' + 'A'.repeat(5000)

let r = await call('/shop', 'PATCH', { receiptLogo: dataUri }, O)
ok('receiptLogo accepts an image data: URI', r.status === 200 && r.body.receiptLogo === dataUri, JSON.stringify(r.body).slice(0, 120))
r = await call('/shop', 'PATCH', { receiptLogo: 'data:text/html;base64,AAAA' }, O)
ok('receiptLogo rejects non-image data: URIs', r.status === 400)
r = await call('/shop', 'PATCH', { receiptLogo: 'https://x.test/l.png' }, O)
ok('receiptLogo still accepts a plain https URL (existing data / older clients)', r.status === 200, JSON.stringify(r.body).slice(0, 100))

await call('/shop', 'PATCH', { logo: dataUri }, O)
r = await call('/shop', 'PATCH', { logo: null, receiptLogo: null }, O)
ok('logo + receiptLogo can be cleared with null', r.status === 200 && !r.body.logo && !r.body.receiptLogo, JSON.stringify(r.body).slice(0, 120))

r = await call('/products', 'POST', { name: 'G', sizeGb: 40, coverUrl: dataUri }, O)
const pid = r.body.id
r = await call('/products/' + pid, 'PATCH', { sizeGb: null, coverUrl: null }, O)
ok('product cover and size can be cleared with null', r.status === 200 && !r.body.coverUrl && r.body.sizeGb == null, JSON.stringify(r.body).slice(0, 120))
r = await call('/products', 'POST', { name: 'X', coverUrl: 'javascript:alert(1)' }, O)
ok('javascript: cover URL rejected', r.status === 400)
r = await call('/products', 'POST', { name: 'Y', coverUrl: 'https://example.com/a.jpg' }, O)
ok('https cover URL still accepted', r.status === 201, String(r.status))
r = await call('/products', 'POST', { name: 'Z', sizeGb: -5 }, O)
ok('negative game size rejected', r.status === 400)

r = await call('/requests', 'POST', { consoleModel: 'PS5 Slim', type: 'game_install', games: ['A'], storageFree: -1 }, C)
ok('negative storageFree rejected', r.status === 400)
r = await call('/requests', 'POST', { consoleModel: 'PS5 Slim', type: 'game_install', games: ['A'] }, C)
const rid = r.body.id
r = await call(`/requests/${rid}/status`, 'PATCH', { status: 'pending' }, O)
ok('setting the same status again is rejected (409, status_unchanged)', r.status === 409 && r.body.code === 'status_unchanged', JSON.stringify(r.body))
r = await call(`/requests/${rid}/status`, 'PATCH', { status: 'accepted' }, O)
ok('a real status change still works', r.status === 200)
r = await call(`/requests/${rid}/status-history`, 'GET', null, O)
ok('history has exactly one entry per real change', r.body.length === 2, JSON.stringify(r.body.map(x => x.status)))

r = await call('/customers/not-a-real-id/note', 'PUT', { note: 'x' }, O)
ok('note for an unknown customer → 404', r.status === 404, `got ${r.status}`)
r = await call(`/customers/${customer.user.id}/note`, 'PUT', { note: 'likes PS5' }, O)
ok('note for a real customer still saves', r.status === 200)

const reg = await call('/auth/register', 'POST', { name: 'Pw', email: 'pw@x.io', password: 'secret1' })
r = await call('/auth/account', 'PATCH', { currentPassword: 'secret1', newPassword: 'secret2' }, reg.body.token, '10.8.0.1')
ok('password change returns a fresh token', r.status === 200 && typeof r.body.token === 'string' && r.body.user?.email === 'pw@x.io', JSON.stringify(r.body))
ok('…the OLD token is revoked', (await call('/requests', 'GET', null, reg.body.token)).status === 401)
ok('…the NEW token works (user is not logged out)', (await call('/requests', 'GET', null, r.body.token)).status === 200)
r = await call('/auth/account', 'PATCH', { currentPassword: 'secret2', email: 'pw2@x.io' }, (await call('/auth/login', 'POST', { identifier: 'pw@x.io', password: 'secret2' })).body.token, '10.8.0.2')
ok('a profile-only update returns the saved user and no new token', r.status === 200 && r.body.user?.email === 'pw2@x.io' && !r.body.token, JSON.stringify(r.body))

const bad = spawnSync(process.execPath, ['dist/backend/src/resetOwner.js', 'abc'], { cwd: new URL('..', import.meta.url).pathname, env: { ...process.env, DATABASE_URL: 'sqlite://' + dbFile, JWT_SECRET: 'x' }, encoding: 'utf8' })
ok('reset-owner refuses a too-short password', bad.status === 1, bad.stderr)
const good = spawnSync(process.execPath, ['dist/backend/src/resetOwner.js', 'brand-new-pass'], { cwd: new URL('..', import.meta.url).pathname, env: { ...process.env, DATABASE_URL: 'sqlite://' + dbFile, JWT_SECRET: 'x' }, encoding: 'utf8' })
ok('reset-owner succeeds', good.status === 0, good.stderr + good.stdout)
ok('…old owner token revoked', (await call('/requests', 'GET', null, O)).status === 401)
ok('…owner can log in with the new password', (await call('/auth/login', 'POST', { identifier: 'owner@gamepilot.test', password: 'brand-new-pass' }, null, '10.8.0.3')).status === 200)
finish()
