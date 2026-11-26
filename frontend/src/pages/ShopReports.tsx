import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { dataProvider } from '../data'
import type { Request } from '../types'
import { buildReport, formatDuration, type RangeKey } from '../utils/reports'

// Calculate reports from loaded requests.

function Stat({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <div className="card" style={{ padding: '14px 16px' }}>
      <div style={{ fontSize: 11, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '.08em', fontFamily: 'Share Tech Mono, monospace' }}>{label}</div>
      <div style={{ fontSize: 26, fontWeight: 800, marginTop: 4 }}>{value}</div>
      {hint && <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 2 }}>{hint}</div>}
    </div>
  )
}

function Bars({ rows, max }: { rows: { label: string; value: number }[]; max: number }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      {rows.map(r => (
        <div key={r.label} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
          <span style={{ width: 130, flexShrink: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.label}</span>
          <div style={{ flex: 1, background: 'var(--border)', borderRadius: 4, height: 10 }}>
            <div style={{ width: `${max ? (r.value / max) * 100 : 0}%`, height: '100%', background: 'var(--cyan)', borderRadius: 4, transition: 'width .3s' }} />
          </div>
          <span style={{ width: 28, textAlign: 'end' }}>{r.value}</span>
        </div>
      ))}
    </div>
  )
}

export default function ShopReports() {
  const { t } = useTranslation()
  const [reqs, setReqs] = useState<Request[] | null>(null)
  const [range, setRange] = useState<RangeKey>('30')
  const [err, setErr] = useState('')

  useEffect(() => { dataProvider.getRequests().then(setReqs).catch(e => setErr(e.message)) }, [])
  const rep = useMemo(() => (reqs ? buildReport(reqs, range) : null), [reqs, range])

  if (err) return <div className="card" style={{ color: '#991b1b' }}>{err}</div>
  if (!rep) return <div className="card"><div className="skeleton-pulse" style={{ height: 80, borderRadius: 8 }} /></div>

  const ranges: [RangeKey, string][] = [['7', t('reports.last7', 'Last 7 days')], ['30', t('reports.last30', 'Last 30 days')], ['all', t('reports.allTime', 'All time')]]
  const maxDay = Math.max(1, ...rep.perDay.map(d => d.count))

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 900, margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
        <h2>{t('nav.reports', 'Reports')}</h2>
        <div style={{ display: 'flex', gap: 6 }}>
          {ranges.map(([k, label]) => (
            <button key={k} className="btn-ghost" style={{ padding: '4px 12px', fontSize: 12, ...(range === k ? { borderColor: 'var(--cyan)', color: 'var(--cyan)' } : {}) }} onClick={() => setRange(k)}>{label}</button>
          ))}
        </div>
      </div>

      {rep.total === 0 ? (
        <div className="card" style={{ color: 'var(--muted)' }}>{t('reports.empty', 'No requests in this period.')}</div>
      ) : (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(135px, 1fr))', gap: 12 }}>
            <Stat label={t('reports.jobs', 'Jobs')} value={rep.total} />
            <Stat label={t('reports.delivered', 'Delivered')} value={rep.delivered} />
            <Stat label={t('reports.open', 'Open now')} value={rep.open} />
            <Stat label={t('reports.rejected', 'Rejected')} value={rep.rejected} />
            <Stat
              label={t('reports.avgTurnaround', 'Avg turnaround')}
              value={rep.avgTurnaroundMs === null ? '—' : formatDuration(rep.avgTurnaroundMs, (k, f) => t(k, f))}
              hint={t('reports.turnaroundHint', 'created → last update, delivered jobs (approximate)')}
            />
            <Stat
              label={t('reports.repeatCustomers', 'Repeat customers')}
              value={`${rep.repeatCustomers} / ${rep.customers}`}
              hint={t('reports.repeatHint', '2+ requests in this period')}
            />
          </div>

          <div className="card">
            <h3 style={{ marginBottom: 10 }}>{t('reports.perDay', 'New requests per day')}</h3>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 3, height: 110 }}>
              {rep.perDay.map(d => (
                <div key={d.date} title={`${d.date}: ${d.count}`} style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', height: '100%' }}>
                  <div style={{ height: `${(d.count / maxDay) * 100}%`, minHeight: d.count ? 3 : 0, background: 'var(--cyan)', borderRadius: '3px 3px 0 0' }} />
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: 'var(--muted)', marginTop: 4 }}>
              <span>{rep.perDay[0].date}</span><span>{rep.perDay[rep.perDay.length - 1].date}</span>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 12 }}>
            <div className="card">
              <h3 style={{ marginBottom: 10 }}>{t('reports.byType', 'Request types')}</h3>
              <Bars max={Math.max(rep.byType.game_install, rep.byType.repair)} rows={[
                { label: t('request.gameInstall', 'Game Install'), value: rep.byType.game_install },
                { label: t('request.repair', 'Repair'), value: rep.byType.repair },
              ]} />
            </div>
            <div className="card">
              <h3 style={{ marginBottom: 10 }}>{t('reports.topGames', 'Most requested games')}</h3>
              {rep.topGames.length === 0
                ? <div style={{ fontSize: 12, color: 'var(--muted)' }}>—</div>
                : <Bars max={rep.topGames[0].count} rows={rep.topGames.map(g => ({ label: g.title, value: g.count }))} />}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
