import { describe, it, expect } from 'vitest'
import { validateBackup } from '../backup'

const now = new Date().toISOString()
const req = (o = {}) => ({ id: 'r1', customerId: 'c1', customerName: 'A', consoleModel: 'PS5', type: 'repair', status: 'ready', createdAt: now, updatedAt: now, ...o })
const good = () => ({
  format: 'gamepilot-shop-backup', version: 3, exportedAt: now,
  requests: [req(), req({ id: 'r2' })], products: [{ id: 'p1', name: 'x' }],
  statusHistory: [{ id: 'h1', requestId: 'r1', status: 'pending', changedAt: now }], serviceLogs: [],
})

describe('validateBackup', () => {
  it('accepts a good file and summarises it', () => {
    const r = validateBackup(good())
    expect(r).toEqual({ ok: true, summary: { requests: 2, products: 1, history: 1, exportedAt: now } })
  })
  it.each([1, 2, 3, 4])('accepts version %s', v => expect(validateBackup({ ...good(), version: v }).ok).toBe(true))
  it('accepts a minimal file with only the format marker', () => expect(validateBackup({ format: 'gamepilot-shop-backup' }).ok).toBe(true))
  it.each([
    ['null', null], ['array', []], ['string', 'x'], ['number', 5], ['wrong format', { format: 'x' }],
    ['no format', {}], ['future version 5', { ...good(), version: 5 }], ['future version 99', { ...good(), version: 99 }], ['version 0', { ...good(), version: 0 }],
    ['requests not list', { ...good(), requests: {} }],
    ['missing id', { ...good(), requests: [req({ id: '' })] }],
    ['duplicate ids', { ...good(), requests: [req(), req()] }],
    ['bad status', { ...good(), requests: [req({ status: 'banana' })] }],
    ['bad type', { ...good(), requests: [req({ type: 'hack' })] }],
    ['bad date', { ...good(), requests: [req({ createdAt: 'nope' })] }],
    ['no customerId', { ...good(), requests: [req({ customerId: undefined })] }],
    ['request is a string', { ...good(), requests: ['x'] }],
    ['orphan history', { ...good(), statusHistory: [{ id: 'h', requestId: 'zzz', status: 'ready', changedAt: now }] }],
    ['history bad status', { ...good(), statusHistory: [{ id: 'h', requestId: 'r1', status: 'zzz', changedAt: now }] }],
    ['orphan service log', { ...good(), serviceLogs: [{ id: 'l', requestId: 'zzz' }] }],
  ])('rejects: %s', (_n, data) => {
    const r = validateBackup(data)
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.error.length).toBeGreaterThan(5)
  })
})
