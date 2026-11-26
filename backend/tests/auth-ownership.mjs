import { startServer } from './_harness.mjs'
const { call, ok, finish, seed } = await startServer('ownership', process.env.OWNERSHIP_PORT || '4556')

const { owner } = await seed()
const ot = owner.token

const regA = await call('/auth/register', 'POST', { name: 'Customer A', email: 'cust-a@test.com', password: 'passA123' })
ok('register customer A', regA.status === 200, JSON.stringify(regA.body).slice(0, 120))
const tokenA = regA.body.token, idA = regA.body.user?.id
const regB = await call('/auth/register', 'POST', { name: 'Customer B', email: 'cust-b@test.com', password: 'passB123' })
ok('register customer B', regB.status === 200)
const tokenB = regB.body.token, idB = regB.body.user?.id

const reqA = await call('/requests', 'POST', { consoleModel: 'PS5 Slim', type: 'game_install', games: ['Spider-Man 2'] }, tokenA)
ok('customer A creates request', reqA.status === 201, JSON.stringify(reqA.body))
const reqIdA = reqA.body?.id
const reqB = await call('/requests', 'POST', { consoleModel: 'PS4 Pro', type: 'repair', issueDescription: 'Overheating' }, tokenB)
ok('customer B creates request', reqB.status === 201)
const reqIdB = reqB.body?.id

const crossRead = await call(`/requests/${reqIdA}`, 'GET', null, tokenB)
ok('customer B CANNOT read customer A request (403)', crossRead.status === 403, `got ${crossRead.status}`)
const crossReadInv = await call(`/requests/${reqIdB}`, 'GET', null, tokenA)
ok('customer A CANNOT read customer B request (403)', crossReadInv.status === 403, `got ${crossReadInv.status}`)
const selfRead = await call(`/requests/${reqIdA}`, 'GET', null, tokenA)
ok('customer A CAN read own request', selfRead.status === 200, JSON.stringify(selfRead.body).slice(0, 80))

const custStatus = await call(`/requests/${reqIdA}/status`, 'PATCH', { status: 'accepted' }, tokenA)
ok('customer CANNOT change request status (403)', custStatus.status === 403, `got ${custStatus.status}`)
const crossStatus = await call(`/requests/${reqIdA}/status`, 'PATCH', { status: 'accepted' }, tokenB)
ok('customer B CANNOT change status on customer A request (403)', crossStatus.status === 403, `got ${crossStatus.status}`)
const ownerStatus = await call(`/requests/${reqIdA}/status`, 'PATCH', { status: 'accepted' }, ot)
ok('owner CAN change status', ownerStatus.status === 200, JSON.stringify(ownerStatus.body).slice(0, 80))
const custPatch = await call(`/requests/${reqIdA}`, 'PATCH', { notes: 'hacked' }, tokenA)
ok('customer CANNOT patch request notes (403)', custPatch.status === 403, `got ${custPatch.status}`)
const crossLogs = await call(`/requests/${reqIdA}/service-logs`, 'GET', null, tokenB)
ok('customer B CANNOT view service logs of customer A request (403)', crossLogs.status === 403, `got ${crossLogs.status}`)
const crossHistory = await call(`/requests/${reqIdA}/status-history`, 'GET', null, tokenB)
ok('customer B CANNOT view history of customer A request (403)', crossHistory.status === 403, `got ${crossHistory.status}`)
const noAuth = await call(`/requests/${reqIdA}`, 'GET', null, null)
ok('unauthenticated GET /requests/:id returns 401', noAuth.status === 401, `got ${noAuth.status}`)

const pwChange = await call('/auth/account', 'PATCH', { currentPassword: 'passA123', newPassword: 'newPassA456' }, tokenA)
ok('customer A password change succeeds', pwChange.status === 200, JSON.stringify(pwChange.body))
const oldTokenRead = await call(`/requests/${reqIdA}`, 'GET', null, tokenA)
ok('old token rejected after password change (401)', oldTokenRead.status === 401, `got ${oldTokenRead.status}`)
const newLoginA = await call('/auth/login', 'POST', { identifier: 'cust-a@test.com', password: 'newPassA456' })
ok('customer A can login with new password', newLoginA.status === 200)
const newRead = await call(`/requests/${reqIdA}`, 'GET', null, newLoginA.body?.token)
ok('new token works after password change', newRead.status === 200, `got ${newRead.status}`)

const beforeReset = await call(`/requests/${reqIdB}`, 'GET', null, tokenB)
ok('customer B token works before reset', beforeReset.status === 200)
const resetRes = await call(`/shop/users/${idB}/reset-password`, 'POST', null, ot)
ok('owner reset-password succeeds', resetRes.status === 200 && !!resetRes.body?.tempPassword, JSON.stringify(resetRes.body))
const afterReset = await call(`/requests/${reqIdB}`, 'GET', null, tokenB)
ok('customer B old token rejected after owner reset (401)', afterReset.status === 401, `got ${afterReset.status}`)
const tempLogin = await call('/auth/login', 'POST', { identifier: 'cust-b@test.com', password: resetRes.body?.tempPassword })
ok('customer B can log in with the temporary password', tempLogin.status === 200, `got ${tempLogin.status}`)

const regC = await call('/auth/register', 'POST', { name: 'Customer C', email: 'cust-c@test.com', password: 'passC123' })
const tokenC = regC.body?.token, idC = regC.body?.user?.id
await call('/requests', 'POST', { consoleModel: 'PS5 Slim', type: 'game_install', games: ['A'] }, tokenC)
const delRes = await call(`/shop/users/${idC}`, 'DELETE', null, ot)
ok('owner can soft-delete customer C', delRes.status === 200, JSON.stringify(delRes.body))
const deletedRead = await call('/requests', 'GET', null, tokenC)
ok('deleted user token rejected (401)', deletedRead.status === 401, `got ${deletedRead.status}`)
const userList = await call('/shop/users', 'GET', null, ot)
ok('soft-deleted user not in /shop/users list', !(userList.body?.users ?? []).some(u => u.id === idC))
finish()
