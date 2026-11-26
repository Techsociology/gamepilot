import type { Request } from '../types'

// Pure report calculations.

export type RangeKey = '7' | '30' | 'all'
const OPEN_STATUSES = ['pending', 'accepted', 'in_progress', 'ready']

interface Report {
  total: number
  delivered: number
  rejected: number
  open: number
  avgTurnaroundMs: number | null
  byType: { game_install: number; repair: number }
  byStatus: Record<string, number>
  perDay: { date: string; count: number }[]
  topGames: { title: string; count: number }[]
  customers: number
  repeatCustomers: number
}

/** Use local dates instead of UTC. */
export function dayKey(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

export function buildReport(requests: Request[], range: RangeKey, now: Date = new Date()): Report {
  // Use calendar days to handle DST correctly.
  const dayStart = (daysBack: number) => new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysBack)
  const days = range === '7' ? 7 : 30
  const cutoff = range === 'all' ? -Infinity : dayStart(Number(range) - 1).getTime()
  const inRange = requests.filter(r => new Date(r.createdAt).getTime() >= cutoff)

  const byStatus: Record<string, number> = {}
  const byType = { game_install: 0, repair: 0 }
  const gameCounts = new Map<string, number>()
  const perCustomer = new Map<string, number>()
  let turnaroundSum = 0, turnaroundN = 0

  for (const r of inRange) {
    byStatus[r.status] = (byStatus[r.status] ?? 0) + 1
    if (r.type === 'repair') byType.repair++; else byType.game_install++
    for (const g of r.games ?? []) {
      const k = g.trim()
      if (k) gameCounts.set(k, (gameCounts.get(k) ?? 0) + 1)
    }
    perCustomer.set(r.customerId, (perCustomer.get(r.customerId) ?? 0) + 1)
    if (r.status === 'delivered') {
      const ms = new Date(r.updatedAt).getTime() - new Date(r.createdAt).getTime()
      if (Number.isFinite(ms) && ms >= 0) { turnaroundSum += ms; turnaroundN++ }
    }
  }

  // Charts show 7 or 30 days; "all" means 30.
  const perDayMap = new Map<string, number>()
  for (let i = days - 1; i >= 0; i--) perDayMap.set(dayKey(dayStart(i)), 0)
  for (const r of requests) {
    const k = dayKey(new Date(r.createdAt))
    if (perDayMap.has(k)) perDayMap.set(k, perDayMap.get(k)! + 1)
  }

  return {
    total: inRange.length,
    delivered: byStatus['delivered'] ?? 0,
    rejected: byStatus['rejected'] ?? 0,
    open: requests.filter(r => OPEN_STATUSES.includes(r.status)).length,
    avgTurnaroundMs: turnaroundN ? turnaroundSum / turnaroundN : null,
    byType,
    byStatus,
    perDay: [...perDayMap].map(([date, count]) => ({ date, count })),
    topGames: [...gameCounts].map(([title, count]) => ({ title, count }))
      .sort((a, b) => b.count - a.count || a.title.localeCompare(b.title)).slice(0, 5),
    customers: perCustomer.size,
    repeatCustomers: [...perCustomer.values()].filter(n => n >= 2).length,
  }
}

type TFn = (key: string, fallback: string) => string

/** Format durations using translated units. */
export function formatDuration(ms: number, t: TFn): string {
  if (!Number.isFinite(ms) || ms < 0) ms = 0
  const mins = Math.floor(ms / 60_000)
  if (mins < 1) return t('reports.lessThanMinute', '<1m')
  const d = Math.floor(mins / 1440), h = Math.floor((mins % 1440) / 60), m = mins % 60
  const u = { d: t('reports.unitDay', 'd'), h: t('reports.unitHour', 'h'), m: t('reports.unitMin', 'm') }
  if (d > 0) return h ? `${d}${u.d} ${h}${u.h}` : `${d}${u.d}`
  if (h > 0) return m ? `${h}${u.h} ${m}${u.m}` : `${h}${u.h}`
  return `${m}${u.m}`
}
