import { startServer } from './_harness.mjs'
const { call, ok, finish, seed } = await startServer('platforms', process.env.PLATFORMS_PORT || '4559')
const { owner } = await seed()
const O = owner.token

let r = await call('/shop', 'PATCH', { customPlatforms: ['Xbox Series'], modelPlatforms: { 'Series X': 'Xbox Series' }, customConsoleModels: ['Series X'] }, O)
ok('shop stores custom platforms and model→platform map', r.status === 200 && r.body.customPlatforms[0] === 'Xbox Series' && r.body.modelPlatforms['Series X'] === 'Xbox Series', JSON.stringify(r.body).slice(0, 160))
r = await call('/shop', 'GET', null, O)
ok('…and returns them as arrays/objects, not JSON strings', Array.isArray(r.body.customPlatforms) && typeof r.body.modelPlatforms === 'object')
r = await call('/shop', 'PATCH', { customPlatforms: [''] }, O)
ok('empty platform name rejected', r.status === 400)

r = await call('/products', 'POST', { name: 'Multi', sizeGb: 60, platforms: ['PS5', 'Xbox Series'], sizeByPlatform: { PS5: 85 } }, O)
ok('product with platforms and per-platform size created (201)', r.status === 201 && r.body.platforms.length === 2 && r.body.sizeByPlatform.PS5 === 85, JSON.stringify(r.body))
const pid = r.body.id
r = await call('/products', 'GET', null, O)
const p = r.body.find(x => x.id === pid)
ok('GET /products decodes platforms + sizeByPlatform', Array.isArray(p.platforms) && p.sizeByPlatform.PS5 === 85 && p.sizeGb === 60, JSON.stringify(p))
r = await call('/products', 'POST', { name: 'Plain' }, O)
ok('a game without platforms means "all" (empty list)', r.body.platforms.length === 0 && Object.keys(r.body.sizeByPlatform).length === 0, JSON.stringify(r.body))
r = await call('/products', 'POST', { name: 'Bad', sizeByPlatform: { PS5: -1 } }, O)
ok('negative per-platform size rejected', r.status === 400)
r = await call('/products/' + pid, 'PATCH', { name: 'Multi 2' }, O)
ok('PATCH without platform fields leaves them unchanged', r.body.platforms.length === 2 && r.body.sizeByPlatform.PS5 === 85, JSON.stringify(r.body))
r = await call('/products/' + pid, 'PATCH', { platforms: [], sizeByPlatform: null }, O)
ok('platforms/sizes can be cleared', r.status === 200 && r.body.platforms.length === 0 && Object.keys(r.body.sizeByPlatform).length === 0, JSON.stringify(r.body))
await call('/products/' + pid, 'PATCH', { platforms: ['PS4'], sizeByPlatform: { PS4: 40 } }, O)

r = await call('/backup/export', 'GET', null, O)
const bp = r.body.products.find(x => x.id === pid)
ok('backup export carries platform data decoded', bp && bp.platforms[0] === 'PS4' && bp.sizeByPlatform.PS4 === 40 && r.body.shop.customPlatforms[0] === 'Xbox Series', JSON.stringify(bp))
const exported = r.body
r = await call('/backup/import', 'POST', exported, O)
ok('backup restores', r.status === 200, JSON.stringify(r.body).slice(0, 100))
r = await call('/products', 'GET', null, O)
const p2 = r.body.find(x => x.id === pid)
ok('…platform data survives a restore', p2 && p2.platforms[0] === 'PS4' && p2.sizeByPlatform.PS4 === 40, JSON.stringify(p2))
finish()
