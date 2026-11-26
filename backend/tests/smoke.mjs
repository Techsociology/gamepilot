import { startServer } from './_harness.mjs'
const { call, ok, finish, seed } = await startServer('smoke', process.env.SMOKE_PORT || 4555)

const { owner, customer, setupStatus } = await seed({ ownerName: 'Marcus Vance', customerName: 'Alex Mercer' })
const ot = owner.token, ct = customer.token
ok('first-run setup creates the owner', setupStatus === 200 && !!ot)
ok('customer registration returns token', !!ct)

const created = await call('/requests', 'POST', { consoleModel: 'PS5 Slim', type: 'game_install', games: ['Elden Ring'] }, ct)
ok('customer can create request', created.status === 201, JSON.stringify(created.body))
const id = created.body.id
let h = (await call(`/requests/${id}/status-history`, 'GET', null, ot)).body
ok('creation history row has changedBy = customer name', h.length === 1 && h[0].changedBy === 'Alex Mercer', JSON.stringify(h))

const p = await call(`/requests/${id}/status`, 'PATCH', { status: 'accepted' }, ot)
ok('owner can change status', p.status === 200, JSON.stringify(p.body))
h = (await call(`/requests/${id}/status-history`, 'GET', null, ot)).body
ok('status change records owner name', h.length === 2 && h[1].status === 'accepted' && h[1].changedBy === 'Marcus Vance', JSON.stringify(h))

const before = (await call('/requests', 'GET', null, ot)).body.length
const exp = (await call('/backup/export', 'GET', null, ot)).body
ok('export has status history with changedBy', exp.statusHistory?.some(x => x.changedBy === 'Marcus Vance'))
const good = await call('/backup/import', 'POST', exp, ot)
ok('valid backup round-trips (200)', good.status === 200, JSON.stringify(good.body))
h = (await call(`/requests/${id}/status-history`, 'GET', null, ot)).body
ok('changedBy survives export → import', h.some(x => x.changedBy === 'Marcus Vance'), JSON.stringify(h))

const clone = () => JSON.parse(JSON.stringify(exp))
const cases = {
  'garbage object': { hello: 'world' },
  'wrong format': { ...clone(), format: 'nope' },
  'invalid status': (() => { const d = clone(); d.requests[0].status = 'banana'; return d })(),
  'invalid date': (() => { const d = clone(); d.requests[0].createdAt = 'not-a-date'; return d })(),
  'invalid type': (() => { const d = clone(); d.requests[0].type = 'hack'; return d })(),
  'missing customerId': (() => { const d = clone(); delete d.requests[0].customerId; return d })(),
  'requests not a list': (() => { const d = clone(); d.requests = 'oops'; return d })(),
  'orphan history row': (() => { const d = clone(); d.statusHistory.push({ id: 'x1', requestId: 'does-not-exist', status: 'ready', changedAt: new Date().toISOString() }); return d })(),
}
for (const [name, data] of Object.entries(cases)) {
  const r = await call('/backup/import', 'POST', data, ot)
  ok(`rejects: ${name}`, r.status === 400 || r.status === 403, `got ${r.status}`)
}
const after = (await call('/requests', 'GET', null, ot)).body.length
ok('rejected imports left data untouched', after === before, `before=${before} after=${after}`)
const cimp = await call('/backup/import', 'POST', exp, ct)
ok('customer cannot import', cimp.status === 403 || cimp.status === 401, `got ${cimp.status}`)
finish()
