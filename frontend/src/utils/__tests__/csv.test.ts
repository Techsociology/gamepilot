import { describe, it, expect } from 'vitest'
import { customersToCsv, requestsToCsv, toCsv } from '../csv'
import type { Request } from '../../types'

const body = (csv: string) => csv.replace('\uFEFF', '').trimEnd().split('\r\n')

describe('toCsv', () => {
  it('starts with a BOM and uses CRLF', () => {
    expect(toCsv(['a', 'b'], [['1', '2']])).toBe('\uFEFFa,b\r\n1,2\r\n')
  })
  it('quotes commas, quotes and newlines', () => {
    expect(body(toCsv(['x'], [['a,b'], ['say "hi"'], ['l1\nl2']]))).toEqual(['x', '"a,b"', '"say ""hi"""', '"l1\nl2"'])
  })
  it('neutralises spreadsheet formulas', () => {
    const rows = body(toCsv(['x'], [['=HYPERLINK("http://evil")'], ['@SUM(A1)'], ['-2+3'], ['+cmd|x'], ['\tfoo']]))
    for (const r of rows.slice(1)) expect(r.replace(/^"/, '').startsWith("'")).toBe(true)
  })
  it('keeps phone numbers and plain numbers untouched', () => {
    expect(body(toCsv(['x'], [['+989140000000'], [-5], ['0914']]))).toEqual(['x', '+989140000000', '-5', '0914'])
  })
  it('renders empty cells for null / undefined and keeps Persian text', () => {
    expect(body(toCsv(['a', 'b', 'c'], [[null, undefined, 'سلام']]))[1]).toBe(',,سلام')
  })
})

describe('exports', () => {
  it('requestsToCsv joins games and has one row per request', () => {
    const r = { id: 'r1', createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-02T00:00:00Z', status: 'pending', type: 'game_install',
      customerId: 'c', customerName: 'Ali, Jr.', consoleModel: 'PS5', games: ['A', 'B'] } as unknown as Request
    const lines = body(requestsToCsv([r]))
    expect(lines).toHaveLength(2)
    expect(lines[1]).toContain('"Ali, Jr."')
    expect(lines[1]).toContain('A; B')
  })
  it('customersToCsv lists request counts', () => {
    const lines = body(customersToCsv([{ id: 'u1', name: 'Sara', phone: '+989120000000', role: 'customer', requestCount: 3 }]))
    expect(lines[1]).toBe('u1,Sara,,+989120000000,3,')
  })
})
