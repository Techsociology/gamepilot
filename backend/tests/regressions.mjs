import Database from 'better-sqlite3'
import { startServer } from './_harness.mjs'
const { call, ok, finish, seed, dbFile } = await startServer('regress', process.env.REGRESS_PORT || '4557')

const st0 = await call('/auth/setup-status')
ok('fresh DB reports needsSetup = true', st0.body?.needsSetup === true, JSON.stringify(st0.body))
const { owner, customer } = await seed({ ownerName: 'Owner', customerName: 'Cust' })
const ot = owner.token, ct = customer.token
const st1 = await call('/auth/setup-status')
ok('after setup needsSetup = false', st1.body?.needsSetup === false)
const again = await call('/auth/setup', 'POST', { name: 'X', email: 'x@x.com', password: 'secret1', shopName: 'S2' }, null, '10.9.0.1')
ok('second setup is rejected (409)', again.status === 409, `got ${again.status}`)

const created = await call('/requests', 'POST', { consoleModel: 'PS5', type: 'game_install', games: ['A'], customerNote: 'call me before 5pm' }, ct)
const fetched = await call('/requests/' + created.body.id, 'GET', null, ct)
ok('customerNote survives a round trip', fetched.body?.customerNote === 'call me before 5pm', JSON.stringify(fetched.body))

const reg = await call('/auth/register', 'POST', { name: 'Dana', email: 'dana@x.com', phone: '09120000001', password: 'secret1' })
const del = await call('/shop/users/' + reg.body.user.id, 'DELETE', null, ot)
ok('owner deletes customer', del.status === 200)
const rereg = await call('/auth/register', 'POST', { name: 'Dana 2', email: 'dana@x.com', phone: '09120000001', password: 'secret1' })
ok('same email + phone can register again after deletion', rereg.status === 200, JSON.stringify(rereg.body))
const dup = await call('/auth/register', 'POST', { name: 'Dana 3', email: 'dana@x.com', password: 'secret1' }, null, '10.9.0.2')
ok('duplicate of an ACTIVE account is rejected with a friendly message', dup.status === 409 && /already registered/i.test(dup.body?.error), JSON.stringify(dup.body))

const badLogin = await call('/auth/login', 'POST', { identifier: 'dana@x.com', password: 'nope-nope' }, null, '10.9.0.4')
ok('failed login carries a translatable error code', badLogin.status === 401 && badLogin.body?.code === 'invalid_credentials', JSON.stringify(badLogin.body))
const noTok = await call('/requests')
ok('missing/expired token → 401 with code session_expired', noTok.status === 401 && noTok.body?.code === 'session_expired', JSON.stringify(noTok.body))

const tok = rereg.body.token
const w1 = await call('/auth/account', 'PATCH', { currentPassword: 'secret1', newPassword: 'a' }, tok, '10.9.0.3')
ok('1-character new password rejected', w1.status === 400, JSON.stringify(w1.body))
const w2 = await call('/auth/account', 'PATCH', { currentPassword: 'secret1', newPassword: '12345' }, tok, '10.9.0.3')
ok('5-character new password rejected', w2.status === 400)
const w3 = await call('/auth/account', 'PATCH', { currentPassword: 'wrong', newPassword: 'longenough' }, tok, '10.9.0.3')
ok('wrong current password rejected', w3.status === 400)
const w4 = await call('/auth/account', 'PATCH', { currentPassword: 'secret1', newPassword: 'sixsix' }, tok, '10.9.0.3')
ok('6-character new password accepted', w4.status === 200, JSON.stringify(w4.body))

let last = 0
for (let i = 0; i < 21; i++) last = (await call('/auth/login', 'POST', { identifier: 'nobody@x.com', password: 'x' }, null, '10.1.0.1')).status
ok('21st failed login from one device is rate limited (429)', last === 429, `got ${last}`)
const other = await call('/auth/login', 'POST', { identifier: 'owner@gamepilot.test', password: 'owner123' }, null, '10.1.0.2')
ok('a DIFFERENT device can still log in', other.status === 200, `got ${other.status}`)
let allOk = true
for (let i = 0; i < 25; i++) if ((await call('/auth/login', 'POST', { identifier: 'owner@gamepilot.test', password: 'owner123' }, null, '10.1.0.3')).status !== 200) allOk = false
ok('25 SUCCESSFUL logins in a row never trip the limiter', allOk)

const phones = [
  ['09140000000', '+989140000000'],
  ['+98 0914 000 0001', '+989140000001'],
  ['00989140000002', '+989140000002'],
  ['+1 (916) 555-1234', '+19165551234'],
  ['+44 20 7946 0958', '+442079460958'],
]
for (const [input, expected] of phones) {
  const r = await call('/auth/register', 'POST', { name: 'P', phone: input, password: 'secret1' }, null, '10.2.0.' + Math.floor(Math.random() * 200 + 1))
  ok(`phone "${input}" → ${expected}`, r.status === 200 && r.body.user?.phone === expected, JSON.stringify(r.body))
}
const badPhone = await call('/auth/register', 'POST', { name: 'P', phone: 'abcdefgh', password: 'secret1' }, null, '10.3.0.1')
ok('garbage phone rejected (400)', badPhone.status === 400, `got ${badPhone.status}`)

const shop = (await call('/shop', 'GET', null, ot)).body
ok('shop has no tax/currency/invoice fields', !['taxRate', 'currency', 'invoiceNotes', 'showTaxAndCurrency'].some(k => k in shop), Object.keys(shop).join(','))
const log = await call('/requests/' + created.body.id + '/service-logs', 'POST', { note: 'cleaned fan', partsUsed: ['paste'], cost: 99 }, ot)
ok('service log accepted, no cost field', log.status === 200 && !('cost' in log.body), JSON.stringify(log.body))
const dbCheck = new Database(dbFile, { readonly: true })
const cols = t => dbCheck.prepare(`PRAGMA table_info(${t})`).all().map(c => c.name)
ok('DB has no dropped columns', !cols('products').includes('price') && !cols('service_logs').includes('technicianId') && !cols('shop').some(c => ['taxRate', 'currency', 'invoiceNotes', 'showTaxAndCurrency'].includes(c)) && !cols('service_logs').includes('cost'))

await call('/requests/' + created.body.id, 'PATCH', { notes: 'internal note' }, ot)
const p2 = await call('/requests/' + created.body.id, 'PATCH', { workDoneNote: 'replaced paste' }, ot)
ok('patching workDoneNote keeps notes', p2.body?.notes === 'internal note' && p2.body?.workDoneNote === 'replaced paste', JSON.stringify(p2.body))

const shopPatch = {
  name: 'Full Shop', address: '1 Main St', phone: '021123', email: 'shop@x.com',
  customConsoleModels: ['PS5 Custom'], hiddenBuiltinConsoles: ['PS3'],
  consoleStorageMap: { 'PS5 Custom': [825, 1024] },
  receiptTagline: 'Play on', receiptFooter: 'Thanks!', receiptLogo: 'https://x.test/l.png',
  receiptConfig: { blocks: [{ type: 'logo', visible: true }], language: 'fa' },
}
const pr = await call('/shop', 'PATCH', shopPatch, ot)
ok('shop PATCH with all fields accepted', pr.status === 200, JSON.stringify(pr.body))
const exp = (await call('/backup/export', 'GET', null, ot)).body
ok('export is version 4 with decoded shop fields', exp.version === 4 && Array.isArray(exp.shop.hiddenBuiltinConsoles) && typeof exp.shop.receiptConfig === 'object', JSON.stringify(exp.shop).slice(0, 200))
await call('/shop', 'PATCH', { name: 'Changed', hiddenBuiltinConsoles: [], consoleStorageMap: {}, receiptTagline: 'x', receiptFooter: 'y', receiptConfig: { blocks: [] }, customConsoleModels: [] }, ot)
const imp = await call('/backup/import', 'POST', exp, ot)
ok('restore succeeds', imp.status === 200, JSON.stringify(imp.body))
const restored = (await call('/shop', 'GET', null, ot)).body
const same = Object.keys(shopPatch).every(k => JSON.stringify(restored[k]) === JSON.stringify(shopPatch[k]))
ok('every shop field is restored', same, JSON.stringify(restored))
const reqAfter = await call('/requests/' + created.body.id, 'GET', null, ot)
ok('customerNote survives restore', reqAfter.body?.customerNote === 'call me before 5pm')

const v3 = JSON.parse(JSON.stringify(exp))
v3.version = 3
v3.shop = { ...v3.shop, hiddenBuiltinConsoles: JSON.stringify(v3.shop.hiddenBuiltinConsoles), receiptConfig: JSON.stringify(v3.shop.receiptConfig), consoleStorageMap: JSON.stringify(v3.shop.consoleStorageMap) }
const impV3 = await call('/backup/import', 'POST', v3, ot)
ok('v3-style backup (string JSON fields) still imports', impV3.status === 200, JSON.stringify(impV3.body))

const r2 = await call('/requests', 'POST', { consoleModel: 'PS4', type: 'repair' }, ct)
await call('/requests/' + r2.body.id + '/service-logs', 'POST', { note: 'will be orphaned?' }, ot)
const trimmed = JSON.parse(JSON.stringify(exp))
await call('/backup/import', 'POST', trimmed, ot)
const orphanLogs = dbCheck.prepare('SELECT COUNT(*) n FROM service_logs WHERE requestId = ?').get(r2.body.id).n
const orphanHist = dbCheck.prepare('SELECT COUNT(*) n FROM status_history WHERE requestId = ?').get(r2.body.id).n
ok('no orphan logs/history after restore', orphanLogs === 0 && orphanHist === 0, `logs=${orphanLogs} history=${orphanHist}`)
dbCheck.close()

ok('login response has no shopId', owner.user && !('shopId' in owner.user), JSON.stringify(owner.user))
ok('export has no shopId', !('shopId' in exp))
const allReqs = (await call('/requests', 'GET', null, ot)).body
const mine = (await call('/requests', 'GET', null, ct)).body
ok('owner sees every request, customer only their own', allReqs.length >= mine.length && mine.every(r => r.customerId === customer.user.id), `${allReqs.length}/${mine.length}`)
const prod = await call('/products', 'POST', { name: 'Test Game', price: 5 }, ot)
const plist = await call('/products', 'GET', null, ct)
ok('customer can browse the single shop catalogue', prod.status === 201 && plist.body.some(p => p.id === prod.body.id) && !('shopId' in plist.body[0]))
ok('products have no price, service logs no technicianId', !('price' in plist.body[0]) && !('technicianId' in log.body), JSON.stringify([plist.body[0], log.body]))
const nt = await call('/customers/' + customer.user.id + '/note', 'PUT', { note: 'regular' }, ot)
const ng = await call('/customers/' + customer.user.id + '/note', 'GET', null, ot)
ok('customer note works without a shop key', nt.status === 200 && ng.body?.note === 'regular', JSON.stringify(ng.body))

const nf = await call('/does-not-exist')
ok('unknown API route → JSON 404', nf.status === 404 && typeof nf.body?.error === 'string', JSON.stringify(nf.body))
const bad = await fetch(`http://localhost:${process.env.REGRESS_PORT || '4557'}/api/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{oops' })
ok('malformed JSON body → JSON 400', bad.status === 400 && (await bad.json()).error === 'Invalid JSON body.')
finish()
