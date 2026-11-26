import { startServer } from './_harness.mjs'
const { call, ok, finish, seed } = await startServer('review', process.env.REVIEW_PORT || '4560')
const { owner, customer } = await seed()
const O = owner.token, C = customer.token

let r = await call('/auth/account', 'PATCH', { currentPassword: 'owner123', phone: '09121234567' }, O)
ok('owner can add a phone number', r.status === 200 && r.body.user.phone === '+989121234567', JSON.stringify(r.body))
r = await call('/auth/account', 'PATCH', { currentPassword: 'owner123', email: '' }, O)
ok('email can be cleared while a phone remains', r.status === 200 && !r.body.user.email, JSON.stringify(r.body))
r = await call('/auth/account', 'PATCH', { currentPassword: 'owner123', phone: '' }, O)
ok('the last contact cannot be removed (400 contact_required)', r.status === 400 && r.body.code === 'contact_required', JSON.stringify(r.body))
r = await call('/auth/account', 'PATCH', { currentPassword: 'owner123', email: 'again@gamepilot.test', phone: null }, O)
ok('swapping contact in one request works (phone null, new email)', r.status === 200 && r.body.user.email === 'again@gamepilot.test' && !r.body.user.phone, JSON.stringify(r.body))
r = await call('/auth/account', 'PATCH', { currentPassword: 'owner123' }, O)
ok('omitting both leaves them unchanged', r.status === 200 && r.body.user.email === 'again@gamepilot.test')

r = await call('/shop/users/' + customer.user.id, 'DELETE', null, O)
ok('customer soft-deleted', r.status === 200)
r = await call('/customers/' + customer.user.id + '/note', 'PUT', { note: 'x' }, O)
ok('note for a deleted customer is 404', r.status === 404, JSON.stringify(r.body))

const reg = await call('/auth/register', 'POST', { name: 'C2', email: 'c2@gamepilot.test', password: 'password123' })
const C2 = reg.body.token
r = await call('/requests', 'POST', { consoleModel: 'PS5 Slim', type: 'game_install' }, C2)
ok('game_install without games is rejected', r.status === 400 && r.body.code === 'games_required', JSON.stringify(r.body))
r = await call('/requests', 'POST', { consoleModel: 'PS5 Slim', type: 'game_install', games: [] }, C2)
ok('…also with an empty list', r.status === 400 && r.body.code === 'games_required')
r = await call('/requests', 'POST', { consoleModel: 'PS5 Slim', type: 'game_install', games: ['A'] }, C2)
ok('game_install with a game is accepted', r.status === 201)
r = await call('/requests', 'POST', { consoleModel: 'PS5 Slim', type: 'repair', issue: 'x' }, C2)
ok('repair needs no games', r.status === 201)

r = await call('/shop', 'PATCH', { name: 'x'.repeat(7 * 1024 * 1024) }, O)
ok('ordinary routes reject a body over 6 MB (413)', r.status === 413, String(r.status))

const exp = (await call('/backup/export', 'GET', null, O)).body
const big = JSON.parse(JSON.stringify(exp))
big.products = Array.from({ length: 24 }, (_, i) => ({ id: 'p' + i, name: 'Game ' + i, coverUrl: 'data:image/png;base64,' + 'A'.repeat(1_000_000) }))
r = await call('/backup/import', 'POST', big, O)
ok('a ~24 MB backup restores through /backup/import', r.status === 200, r.status + ' ' + JSON.stringify(r.body).slice(0, 120))
r = await call('/products', 'GET', null, O)
ok('…and all 24 games are there', Array.isArray(r.body) && r.body.length === 24, String(r.body?.length))
r = await call('/backup/import', 'POST', big, C2)
ok('a customer cannot use the big-body route (403)', r.status === 403, String(r.status))
r = await call('/backup/import', 'POST', big)
ok('…nor can an anonymous caller (401)', r.status === 401, String(r.status))

const dup = JSON.parse(JSON.stringify(exp))
dup.requests = [...(dup.requests ?? [])]
const now = new Date().toISOString()
const rq = { id: 'dup1', customerId: 'c', customerName: 'n', consoleModel: 'PS5', type: 'repair', status: 'pending', createdAt: now, updatedAt: now }
dup.requests.push(rq, { ...rq })
r = await call('/backup/import', 'POST', dup, O)
ok('duplicate request ids → 400 backup_duplicate_id', r.status === 400 && r.body.code === 'backup_duplicate_id', JSON.stringify(r.body))
const dupP = JSON.parse(JSON.stringify(exp)); dupP.products = [{ id: 'z', name: 'a' }, { id: 'z', name: 'b' }]
r = await call('/backup/import', 'POST', dupP, O)
ok('duplicate product ids → 400 backup_duplicate_id', r.status === 400 && r.body.code === 'backup_duplicate_id', JSON.stringify(r.body))
r = await call('/backup/import', 'POST', { ...exp, version: 5 }, O)
ok('a newer backup version is refused', r.status === 400, String(r.status))
finish()
