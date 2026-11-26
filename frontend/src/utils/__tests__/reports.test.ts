import { describe, it, expect } from 'vitest'
import { buildReport, formatDuration, dayKey } from '../reports'
import type { Request } from '../../types'

const NOW = new Date(2026, 8, 30, 15, 0, 0)
const at = (daysAgo: number, h = 10) => new Date(2026, 8, 30 - daysAgo, h, 0, 0).toISOString()
const mk = (o: Partial<Request>): Request => ({
  id: Math.random().toString(36).slice(2), customerId: 'c1', customerName: 'A',
  consoleModel: 'PS5 Fat', type: 'game_install', status: 'pending',
  createdAt: at(0), updatedAt: at(0), ...o,
} as Request)
const t = (_k: string, f: string) => f

describe('buildReport', () => {
  it('"open" counts every unfinished job, not only those created inside the range', () => {
    const list = [mk({ status: 'pending', createdAt: at(100) }), mk({ status: 'ready', createdAt: at(1) }), mk({ status: 'delivered', createdAt: at(100) })]
    const r = buildReport(list, '7', NOW)
    expect(r.total).toBe(1)
    expect(r.open).toBe(2)
  })
  it('does not skip or repeat a day across a DST change', () => {
    const env = (globalThis as unknown as { process: { env: Record<string, string | undefined> } }).process.env
    const prev = env.TZ
    env.TZ = 'America/New_York'          // US DST started on March 8, 2026.
    try {
      const now = new Date(2026, 2, 10, 12, 0)
      const r = buildReport([], '7', now)
      const keys = r.perDay.map(d => d.date)
      expect(new Set(keys).size).toBe(7)
      expect(keys).toEqual(['2026-03-04', '2026-03-05', '2026-03-06', '2026-03-07', '2026-03-08', '2026-03-09', '2026-03-10'])
    } finally { if (prev === undefined) delete env.TZ; else env.TZ = prev }
  })
  it('handles an empty list', () => {
    const r = buildReport([], '30', NOW)
    expect(r.total).toBe(0); expect(r.avgTurnaroundMs).toBeNull()
    expect(r.perDay).toHaveLength(30); expect(r.topGames).toEqual([])
  })
  it('counts statuses, open jobs and types', () => {
    const r = buildReport([
      mk({ status: 'pending' }), mk({ status: 'ready' }), mk({ status: 'delivered' }),
      mk({ status: 'rejected' }), mk({ type: 'repair', status: 'in_progress' }),
    ], '30', NOW)
    expect(r.total).toBe(5); expect(r.delivered).toBe(1); expect(r.rejected).toBe(1)
    expect(r.open).toBe(3); expect(r.byType).toEqual({ game_install: 4, repair: 1 })
  })
  it('range filters by creation date; "all" keeps everything', () => {
    const list = [mk({ createdAt: at(0) }), mk({ createdAt: at(6) }), mk({ createdAt: at(7) }), mk({ createdAt: at(200) })]
    expect(buildReport(list, '7', NOW).total).toBe(2)
    expect(buildReport(list, '30', NOW).total).toBe(3)
    expect(buildReport(list, 'all', NOW).total).toBe(4)
  })
  it('range boundary: local midnight of the first day is included, 1 ms earlier is not', () => {
    const edge = new Date(2026, 8, 24, 0, 0, 0, 0)
    const list = [mk({ createdAt: edge.toISOString() }), mk({ createdAt: new Date(edge.getTime() - 1).toISOString() })]
    expect(buildReport(list, '7', NOW).total).toBe(1)
  })
  it('average turnaround only uses delivered jobs and ignores negative spans', () => {
    const r = buildReport([
      mk({ status: 'delivered', createdAt: at(2, 10), updatedAt: at(2, 12) }),
      mk({ status: 'delivered', createdAt: at(3, 10), updatedAt: at(3, 14) }),
      mk({ status: 'delivered', createdAt: at(1, 10), updatedAt: at(2, 10) }),
      mk({ status: 'ready', createdAt: at(1, 10), updatedAt: at(0, 10) }),
    ], '30', NOW)
    expect(r.avgTurnaroundMs).toBe(3 * 3_600_000)
  })
  it('top games are ranked, trimmed, case-sensitive-stable and capped at 5', () => {
    const games = ['A', 'B', 'C', 'D', 'E', 'F']
    const list = games.map((g, i) => mk({ games: Array(6 - i).fill(g) }))
    list.push(mk({ games: ['  A  ', ''] }))
    const r = buildReport(list, '30', NOW)
    expect(r.topGames).toHaveLength(5)
    expect(r.topGames[0]).toEqual({ title: 'A', count: 7 })
    expect(r.topGames.map(g => g.title)).not.toContain('F')
  })
  it('repeat customers = 2+ requests in range', () => {
    const r = buildReport([mk({ customerId: 'a' }), mk({ customerId: 'a' }), mk({ customerId: 'b' })], '30', NOW)
    expect(r.customers).toBe(2); expect(r.repeatCustomers).toBe(1)
  })
  it('perDay is oldest→newest, local-day keyed, and counts only inside the window', () => {
    const r = buildReport([mk({ createdAt: at(0) }), mk({ createdAt: at(0, 23) }), mk({ createdAt: at(6) }), mk({ createdAt: at(40) })], '7', NOW)
    expect(r.perDay).toHaveLength(7)
    expect(r.perDay[6]).toEqual({ date: dayKey(NOW), count: 2 })
    expect(r.perDay[0].count).toBe(1)
    expect(r.perDay.reduce((n, d) => n + d.count, 0)).toBe(3)
  })
})

describe('formatDuration', () => {
  it.each([
    [0, '<1m'], [59_000, '<1m'], [60_000, '1m'], [3_600_000, '1h'], [5_400_000, '1h 30m'],
    [86_400_000, '1d'], [90_000_000, '1d 1h'], [-5, '<1m'], [NaN, '<1m'],
  ])('%s ms → %s', (ms, out) => expect(formatDuration(ms as number, t)).toBe(out))
})
