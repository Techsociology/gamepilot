import { useEffect, useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { dataProvider } from '../data'
import type { Request, Shop } from '../types'
import { ThermalReceipt } from '../components/ThermalReceipt'
import { useTranslation } from 'react-i18next'
import { shortId } from '../utils/shortId'

type SortKey = 'default' | 'waiting'

function msWaiting(r: Request): number {
  return Date.now() - new Date(r.createdAt).getTime()
}

function fmtWaiting(ms: number): string {
  const h = Math.floor(ms / 3_600_000)
  if (h < 24) return `${h}h`
  return `${Math.floor(h / 24)}d ${h % 24}h`
}

function isToday(dateStr: string): boolean {
  const d = new Date(dateStr)
  const now = new Date()
  return d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
}

function waitColor(ms: number): string | undefined {
  const days = ms / 86_400_000
  if (days >= 5) return 'rgba(255,45,120,.10)'
  if (days >= 2) return 'rgba(251,191,36,.07)'
  return undefined
}

export default function ShopDashboard() {
  const { t } = useTranslation()
  const [reqs, setReqs] = useState<Request[]>([])
  const [shop, setShop] = useState<Shop | null>(null)
  const [statusFilter, setStatusFilter] = useState('')
  const [search, setSearch] = useState('')
  const [thermalFor, setThermalFor] = useState<string | null>(null)
  const [sortKey, setSortKey] = useState<SortKey>('default')
  const [todayOnly, setTodayOnly] = useState(false)
  const [, tick] = useState(0)
  // Prevent the empty-state flash while loading.
  const [loading, setLoading] = useState(true)
  // Revert optimistic updates on failure.
  const [pendingIds, setPendingIds] = useState<Set<string>>(new Set())
  const [statusErr, setStatusErr] = useState('')
  const [loadErr, setLoadErr] = useState('')
  // First click prepares the action and optional note.
  const [noteFor, setNoteFor] = useState<{ id: string; status: string } | null>(null)
  const [noteText, setNoteText] = useState('')

  const load = () => {
    setLoadErr('')
    dataProvider.getRequests().then(setReqs).catch(e => setLoadErr(e?.message || '')).finally(() => setLoading(false))
    dataProvider.getShop().then(setShop).catch(() => {})
  }
  useEffect(() => { load() }, [])

  useEffect(() => {
    const id = setInterval(() => tick(n => n + 1), 60_000)
    return () => clearInterval(id)
  }, [])

  const updateStatus = async (id: string, status: any, note?: string) => {
    const prevStatus = reqs.find(r => r.id === id)?.status
    setStatusErr('')
    setReqs(prev => prev.map(r => r.id === id ? { ...r, status } : r))
    setPendingIds(prev => new Set(prev).add(id))
    try {
      await dataProvider.updateRequestStatus(id, status, note)
      load()
    } catch (e: any) {
      setReqs(prev => prev.map(r => r.id === id && prevStatus ? { ...r, status: prevStatus } : r))
      setStatusErr(e?.message || t('request.failedStatus', 'Failed to update status.'))
    } finally {
      setPendingIds(prev => { const next = new Set(prev); next.delete(id); return next })
    }
  }

  const stageStatus = (id: string, status: string) => {
    setNoteFor({ id, status })
    setNoteText('')
  }

  const confirmStatus = () => {
    if (!noteFor) return
    updateStatus(noteFor.id, noteFor.status, noteText.trim() || undefined)
    setNoteFor(null)
    setNoteText('')
  }

  const cancelNote = () => { setNoteFor(null); setNoteText('') }

  const printReceipt = () => window.print()

  const pending = reqs.filter(r => r.status === 'pending').length
  const todayCount = reqs.filter(r => isToday(r.createdAt) || isToday(r.updatedAt)).length

  const searchLower = search.trim().toLowerCase()
  const filtered = useMemo(() => {
    let list = reqs.filter(r => {
      const matchesStatus = !statusFilter || r.status === statusFilter
      const matchesToday = !todayOnly || isToday(r.createdAt) || isToday(r.updatedAt)
      const matchesSearch = !searchLower
        || r.customerName.toLowerCase().includes(searchLower)
        || (r.customerPhone ?? '').toLowerCase().includes(searchLower)
        || r.consoleModel.toLowerCase().includes(searchLower)
        || r.id.toLowerCase().includes(searchLower)
        || shortId(r.id).toLowerCase().includes(searchLower)
      return matchesStatus && matchesSearch && matchesToday
    })
    if (sortKey === 'waiting') list = [...list].sort((a, b) => msWaiting(b) - msWaiting(a))
    return list
  }, [reqs, statusFilter, searchLower, sortKey, todayOnly])

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
        <h2>{t('shop.queue')}</h2>
        <div style={{ display: 'flex', gap: 16, fontSize: 13, color: 'var(--muted)' }}>
          <span>{t('shop.total', 'Total')}: <b style={{ color: 'var(--text)' }}>{reqs.length}</b></span>
          <span>{t('shop.pending', 'Pending')}: <b style={{ color: '#fbbf24' }}>{pending}</b></span>
          <button
            onClick={() => setTodayOnly(v => !v)}
            className={todayOnly ? 'btn-gradient' : 'btn-ghost'}
            style={{ fontSize: 12, padding: '4px 10px' }}
          >
            {t('shop.today', 'Today')} {todayCount > 0 && `(${todayCount})`}
          </button>
        </div>
      </div>

      {loadErr && (
        <div style={{ color: '#991b1b', background: '#fee2e2', padding: 12, borderRadius: 10, fontSize: 13 }}>{loadErr}</div>
      )}
      {statusErr && (
        <div style={{ color: '#991b1b', background: '#fee2e2', padding: 12, borderRadius: 10, fontSize: 13, cursor: 'pointer' }} onClick={() => setStatusErr('')}>
          {statusErr} ×
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <input
            type="text"
            placeholder={t('shop.searchPlaceholder', 'Search by name, phone, console or ticket ID…')}
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ maxWidth: 360, flex: 1 }}
          />
          <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
            <span style={{ fontSize: 11, color: 'var(--muted)', letterSpacing: '.08em', textTransform: 'uppercase', fontFamily: 'Share Tech Mono, monospace' }}>{t('shop.sort', 'Sort')}:</span>
            {([['default', t('shop.sortDefault', 'Default')], ['waiting', t('shop.sortWaiting', 'Waiting ↓')]] as [SortKey, string][]).map(([k, label]) => (
              <button
                key={k}
                className={sortKey === k ? 'btn-gradient' : 'btn-ghost'}
                style={{ padding: '6px 10px', fontSize: 11 }}
                onClick={() => setSortKey(k)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {['', 'pending', 'accepted', 'in_progress', 'ready', 'delivered', 'rejected'].map(s => (
            <button
              key={s}
              className={statusFilter === s ? 'btn-gradient' : 'btn-ghost'}
              style={{ padding: '6px 12px', fontSize: 12 }}
              onClick={() => setStatusFilter(s)}
            >
              {s ? t(`request.${s === 'in_progress' ? 'inProgress' : s}`, s) : t('shop.all', 'All')}
              {s === 'pending' && pending > 0 && (
                <span style={{ marginLeft: 6, background: '#dc2626', color: '#fff', borderRadius: '50%', padding: '1px 6px', fontSize: 11 }}>
                  {pending}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      <div className="card" style={{ padding: 0, overflow: 'auto' }}>
        <table>
          <thead>
            <tr>
              <th>{t('shop.ticket', 'Ticket')}</th>
              <th>{t('settings.customer', 'Customer')}</th>
              <th>{t('shop.colConsole', 'Console')}</th>
              <th>{t('shop.storage', 'Storage')}</th>
              <th>{t('shop.colType', 'Type')}</th>
              <th>{t('shop.waiting', 'Waiting')}</th>
              <th>{t('shop.status', 'Status')}</th>
              <th>{t('shop.actions', 'Actions')}</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr><td colSpan={8} style={{ padding: 0 }}>
                {[0, 1, 2].map(i => (
                  <div key={i} style={{ display: 'flex', gap: 16, padding: '14px 16px', borderBottom: '1px solid var(--border)' }}>
                    <div className="skeleton-pulse" style={{ height: 14, width: 60, borderRadius: 4 }} />
                    <div className="skeleton-pulse" style={{ height: 14, width: 120, borderRadius: 4 }} />
                    <div className="skeleton-pulse" style={{ height: 14, width: 80, borderRadius: 4 }} />
                    <div className="skeleton-pulse" style={{ height: 14, width: 90, borderRadius: 4, marginLeft: 'auto' }} />
                  </div>
                ))}
              </td></tr>
            )}
            {!loading && !loadErr && filtered.length === 0 && (
              <tr><td colSpan={8} style={{ textAlign: 'center', padding: 24, color: 'var(--muted)' }}>
                {search ? t('shop.noResultsFor', 'No results for "{{search}}"', { search }) : t('shop.noRequests', 'No requests')}
              </td></tr>
            )}
            {filtered.map(r => {
              const waiting = msWaiting(r)
              const active = ['accepted', 'in_progress', 'pending', 'ready'].includes(r.status)
              const rowBg = active ? waitColor(waiting) : undefined
              return (
                <tr key={r.id} style={{ background: rowBg }}>
                  <td><Link to={'/request/' + r.id} style={{ fontWeight: 700 }}><bdi dir="ltr">#{shortId(r.id)}</bdi></Link></td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{r.customerName}</div>
                    {r.customerPhone && (
                      <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 1 }}><bdi dir="ltr">{r.customerPhone}</bdi></div>
                    )}
                  </td>
                  <td>{r.consoleModel}</td>
                  <td style={{ fontSize: 13, color: 'var(--muted)' }}>
                    <bdi dir="ltr">
                      {r.consoleStorageGb != null
                        ? r.consoleStorageGb >= 1024
                          ? `${(r.consoleStorageGb / 1024).toFixed(0)} TB`
                          : `${r.consoleStorageGb} GB`
                        : '—'}
                      {r.storageFree != null && (
                        <span style={{ marginInlineStart: 4 }}>({t('shop.storageFree', '{{n}} GB free', { n: r.storageFree })})</span>
                      )}
                    </bdi>
                  </td>
                  <td>
                    {r.type === 'game_install' ? (
                      <span title={r.games?.join(', ')}>
                        🎮 {r.games?.length || 0} {r.games?.length === 1 ? t('shop.game', 'game') : t('shop.gamesCount2', 'games')}
                      </span>
                    ) : `🔧 ${t('request.repair', 'Repair')}`}
                  </td>
                  <td style={{ fontSize: 12, fontFamily: 'Share Tech Mono, monospace', color: active && waiting > 2 * 86_400_000 ? '#fbbf24' : 'var(--muted)' }}>
                    {active ? <bdi dir="ltr">{fmtWaiting(waiting)}</bdi> : '—'}
                  </td>
                  <td><span className={'badge badge-' + r.status} style={{ opacity: pendingIds.has(r.id) ? 0.5 : 1 }}>{t(`request.${r.status === 'in_progress' ? 'inProgress' : r.status}`, r.status)}</span></td>
                  <td>
                    {noteFor?.id === r.id ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, minWidth: 220 }}>
                        <textarea
                          autoFocus
                          placeholder={t('shop.noteOptional', 'Note (optional)…')}
                          value={noteText}
                          onChange={e => setNoteText(e.target.value)}
                          onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) confirmStatus() }}
                          rows={2}
                          style={{ fontSize: 12, padding: '6px 8px', resize: 'vertical', minHeight: 52, width: '100%' }}
                        />
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button className="btn-gradient" style={{ padding: '5px 10px', fontSize: 12, flex: 1 }} onClick={confirmStatus}>
                            {t('common.confirm', 'Confirm')}
                          </button>
                          <button className="btn-ghost" style={{ padding: '5px 10px', fontSize: 12 }} onClick={cancelNote}>
                            {t('common.cancel', 'Cancel')}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                        {r.status === 'pending' && (
                          <>
                            <button disabled={pendingIds.has(r.id)} className="btn-gradient" style={{ padding: '6px 12px', fontSize: 12, minHeight: 34, opacity: pendingIds.has(r.id) ? 0.5 : 1, cursor: pendingIds.has(r.id) ? 'default' : 'pointer' }} onClick={() => stageStatus(r.id, 'accepted')}>{t('shop.accept')}</button>
                            <button disabled={pendingIds.has(r.id)} className="btn-ghost" style={{ padding: '6px 12px', fontSize: 12, minHeight: 34, color: '#ff6096', opacity: pendingIds.has(r.id) ? 0.5 : 1, cursor: pendingIds.has(r.id) ? 'default' : 'pointer' }} onClick={() => stageStatus(r.id, 'rejected')}>{t('shop.reject')}</button>
                          </>
                        )}
                        {r.status === 'accepted' && <button disabled={pendingIds.has(r.id)} className="btn-ghost" style={{ padding: '6px 12px', fontSize: 12, minHeight: 34, opacity: pendingIds.has(r.id) ? 0.5 : 1, cursor: pendingIds.has(r.id) ? 'default' : 'pointer' }} onClick={() => stageStatus(r.id, 'in_progress')}>{t('shop.start', 'Start')}</button>}
                        {r.status === 'in_progress' && <button disabled={pendingIds.has(r.id)} className="btn-ghost" style={{ padding: '6px 12px', fontSize: 12, minHeight: 34, opacity: pendingIds.has(r.id) ? 0.5 : 1, cursor: pendingIds.has(r.id) ? 'default' : 'pointer' }} onClick={() => stageStatus(r.id, 'ready')}>{t('shop.markReady', 'Mark Ready')}</button>}
                        {r.status === 'ready' && <button disabled={pendingIds.has(r.id)} className="btn-gradient" style={{ padding: '6px 12px', fontSize: 12, minHeight: 34, opacity: pendingIds.has(r.id) ? 0.5 : 1, cursor: pendingIds.has(r.id) ? 'default' : 'pointer' }} onClick={() => stageStatus(r.id, 'delivered')}>{t('shop.deliver', 'Deliver')}</button>}
                        <button className="btn-ghost" style={{ padding: '6px 12px', fontSize: 12, minHeight: 34 }} onClick={() => setThermalFor(thermalFor === r.id ? null : r.id)}>{t('shop.receipt', 'Receipt')}</button>
                      </div>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {thermalFor && shop && reqs.find(r => r.id === thermalFor) && (
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <b>{t('shop.dropOffReceipt', 'Drop-off Receipt')}</b>
            <button className="btn-gradient" style={{ padding: '6px 10px', fontSize: 12 }} onClick={printReceipt}>
              🖨️ {t('shop.print', 'Print')}
            </button>
          </div>
          <ThermalReceipt req={reqs.find(r => r.id === thermalFor)!} shop={shop} />
        </div>
      )}
    </div>
  )
}
