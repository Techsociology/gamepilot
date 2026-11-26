import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { dataProvider } from '../data'
import type { Request, Shop, ServiceLog, CustomerNote, StatusHistoryEntry } from '../types'
import { ThermalReceipt } from '../components/ThermalReceipt'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../context/AuthContext'
import { formatDuration } from '../utils/reports'
import { shortId } from '../utils/shortId'

function ServiceLogPanel({ requestId }: { requestId: string }) {
  const { t } = useTranslation()
  const [logs, setLogs] = useState<ServiceLog[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [note, setNote] = useState('')
  const [partsRaw, setPartsRaw] = useState('')
  const [error, setError] = useState('')

  const loadLogs = () => {
    dataProvider.getServiceLogs(requestId).then(setLogs).catch(() => {}).finally(() => setLoading(false))
  }
  useEffect(() => { loadLogs() }, [requestId])

  const handleAdd = async () => {
    if (!note.trim() && !partsRaw.trim()) { setError(t('request.addNoteOrPart', 'Add at least a note or a part.')); return }
    setSaving(true); setError('')
    try {
      const partsUsed = partsRaw.split(',').map(p => p.trim()).filter(Boolean)
      await dataProvider.createServiceLog(requestId, { note: note.trim(), partsUsed })
      setNote(''); setPartsRaw(''); setShowForm(false); loadLogs()
    } catch (e: any) { setError(e.message || t('request.failedToSave', 'Failed to save.')) }
    finally { setSaving(false) }
  }

  if (loading) return <div style={{ fontSize: 13, color: 'var(--muted)', padding: '8px 0' }}>{t('request.loadingLog', 'Loading log…')}</div>

  return (
    <div style={{ marginTop: 16, borderTop: '1px solid var(--border)', paddingTop: 14 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
        <span style={{ fontWeight: 700, fontSize: 14 }}>🔩 {t('request.serviceLog', 'Service Log')}</span>
        {logs.length > 0 && (
          <span style={{ fontSize: 11, fontWeight: 700, background: 'var(--gradient-soft)', border: '1px solid var(--border)', borderRadius: 20, padding: '1px 8px' }}>
            {logs.length} {logs.length === 1 ? 'entry' : 'entries'}
          </span>
        )}
      </div>
      {logs.length === 0
        ? <div style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 10 }}>{t('request.noEntries', 'No entries yet.')}</div>
        : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 12 }}>
            {logs.map((log, idx) => (
              <div key={log.id} style={{ padding: '10px 14px', borderRadius: 10, background: 'var(--bg)', border: '1px solid var(--border)', fontSize: 13 }}>
                <div style={{ fontSize: 11, color: 'var(--muted)', marginBottom: 4 }}>Entry #{idx + 1} · {new Date(log.createdAt).toLocaleString()}</div>
                {log.note && <div style={{ marginBottom: log.partsUsed.length ? 6 : 0, lineHeight: 1.5 }}>{log.note}</div>}
                {log.partsUsed.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 4 }}>
                    {log.partsUsed.map((p, i) => (
                      <span key={i} style={{ background: 'var(--gradient-soft)', border: '1px solid var(--border)', borderRadius: 6, padding: '2px 8px', fontSize: 11, fontWeight: 600 }}>🔧 {p}</span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )
      }
      {showForm ? (
        <div style={{ padding: 14, borderRadius: 10, background: 'var(--bg-soft)', border: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div>
              <label>{t('request.note', 'Note')}</label>
              <textarea rows={3} placeholder={t('request.whatWasDone', 'What was done?')} value={note} onChange={e => setNote(e.target.value)} style={{ resize: 'vertical' }} />
            </div>
            <div>
              <label>{t('request.partsUsed', 'Parts used')} <span style={{ fontWeight: 400, color: 'var(--muted)' }}>{t('request.partsUsedHint', '(comma-separated)')}</span></label>
              <input type="text" placeholder={t('request.partsPlaceholder', 'Thermal paste, HDMI port…')} value={partsRaw} onChange={e => setPartsRaw(e.target.value)} />
            </div>
            {error && <div style={{ fontSize: 12, color: '#ff6096', padding: '6px 10px', background: 'rgba(255,45,120,.08)', borderRadius: 8 }}>{error}</div>}
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn-gradient" onClick={handleAdd} disabled={saving}>{saving ? t('request.saving', 'Saving…') : t('request.addEntry', '+ Add Entry')}</button>
              <button className="btn-ghost" onClick={() => { setShowForm(false); setError('') }}>{t('common.cancel', 'Cancel')}</button>
            </div>
          </div>
        </div>
      ) : (
        <button className="btn-ghost" style={{ fontSize: 13, padding: '6px 12px' }} onClick={() => setShowForm(true)}>+ Add service entry</button>
      )}
    </div>
  )
}

function WorkDonePanel({ req, onSaved }: { req: Request; onSaved: (note: string) => void }) {
  const { t } = useTranslation()
  const [editing, setEditing] = useState(false)
  const [val, setVal] = useState(req.workDoneNote || '')
  const [err, setErr] = useState('')
  const [saving, setSaving] = useState(false)

  const save = async () => {
    setSaving(true)
    try {
      setErr('')
      await dataProvider.updateRequest(req.id, { workDoneNote: val })
      onSaved(val)
      setEditing(false)
    } catch (e: any) { setErr(e?.message || 'Could not save.') }
    finally { setSaving(false) }
  }

  return (
    <div style={{ marginTop: 16, borderTop: '1px solid var(--border)', paddingTop: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <span style={{ fontWeight: 700, fontSize: 14 }}>✅ {t('request.workDone', 'Work Done')}</span>
        {!editing && (
          <button className="btn-ghost" style={{ fontSize: 12, padding: '4px 10px' }} onClick={() => setEditing(true)}>
            {req.workDoneNote ? 'Edit' : '+ Add'}
          </button>
        )}
      </div>
      {!editing ? (
        req.workDoneNote
          ? <div style={{ fontSize: 13, color: 'var(--text)', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>{req.workDoneNote}</div>
          : <div style={{ fontSize: 13, color: 'var(--muted)' }}>{t('request.noWorkNote', 'No work done note yet. This will print on the receipt.')}</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <textarea
            rows={3}
            value={val}
            onChange={e => setVal(e.target.value)}
            placeholder={t('request.workNotePlaceholder', 'e.g. Replaced thermal paste, cleaned fan, reapplied heatsink…')}
            style={{ resize: 'vertical' }}
            autoFocus
          />
          {err && <div style={{ color: '#991b1b', background: '#fee2e2', padding: 10, borderRadius: 10, fontSize: 13, cursor: 'pointer' }} onClick={() => setErr('')}>{err} ×</div>}
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn-gradient" onClick={save} disabled={saving}>{saving ? t('request.saving', 'Saving…') : t('common.save', 'Save')}</button>
            <button className="btn-ghost" onClick={() => { setEditing(false); setVal(req.workDoneNote || '') }}>{t('common.cancel', 'Cancel')}</button>
          </div>
        </div>
      )}
    </div>
  )
}

function CustomerNotePanel({ customerId }: { customerId: string }) {
  const { t } = useTranslation()
  const [note, setNote] = useState<CustomerNote | null>(null)
  const [editing, setEditing] = useState(false)
  const [val, setVal] = useState('')
  const [err, setErr] = useState('')
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    dataProvider.getCustomerNote(customerId)
      .then(n => { setNote(n); setVal(n?.note || '') })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [customerId])

  const save = async () => {
    setSaving(true)
    try {
      setErr('')
      const saved = await dataProvider.saveCustomerNote(customerId, val)
      setNote(saved); setEditing(false)
    } catch (e: any) { setErr(e?.message || 'Could not save.') }
    finally { setSaving(false) }
  }

  if (loading) return null

  return (
    <div style={{ marginTop: 12, padding: '12px 14px', borderRadius: 10, background: 'var(--bg-soft)', border: '1px solid var(--border)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
        <span style={{ fontWeight: 700, fontSize: 13 }}>📋 {t('request.ownerNote', 'Owner note about this customer')}</span>
        {!editing && (
          <button className="btn-ghost" style={{ fontSize: 11, padding: '3px 8px' }} onClick={() => setEditing(true)}>
            {note?.note ? 'Edit' : '+ Add'}
          </button>
        )}
      </div>
      {!editing ? (
        note?.note
          ? <div style={{ fontSize: 13, lineHeight: 1.6, whiteSpace: 'pre-wrap', color: 'var(--text)' }}>{note.note}</div>
          : <div style={{ fontSize: 12, color: 'var(--muted)' }}>{t('request.noCustomerNote', 'No note yet. Add reminders about this customer.')}</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 6 }}>
          <textarea
            rows={3}
            value={val}
            onChange={e => setVal(e.target.value)}
            placeholder={t('request.customerNotePlaceholder', "e.g. Always brings PS4 Fat, prefers jailbroken, don't call before noon…")}
            style={{ resize: 'vertical' }}
            autoFocus
          />
          {err && <div style={{ color: '#991b1b', background: '#fee2e2', padding: 10, borderRadius: 10, fontSize: 13, cursor: 'pointer' }} onClick={() => setErr('')}>{err} ×</div>}
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn-gradient" onClick={save} disabled={saving}>{saving ? t('request.saving', 'Saving…') : t('common.save', 'Save')}</button>
            <button className="btn-ghost" onClick={() => { setEditing(false); setVal(note?.note || '') }}>{t('common.cancel', 'Cancel')}</button>
          </div>
        </div>
      )}
    </div>
  )
}

const STATUS_ICONS: Record<string, string> = {
  pending:     '🕐',
  accepted:    '✅',
  rejected:    '❌',
  in_progress: '🔧',
  ready:       '📦',
  delivered:   '🎉',
}

const STATUS_COLORS: Record<string, string> = {
  pending:     '#d97706',
  accepted:    '#2563eb',
  rejected:    '#dc2626',
  in_progress: '#7c3aed',
  ready:       '#059669',
  delivered:   '#16a34a',
}

function StatusTimeline({ requestId }: { requestId: string }) {
  const { t } = useTranslation()
  const [entries, setEntries] = useState<StatusHistoryEntry[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    dataProvider.getStatusHistory(requestId)
      .then(setEntries)
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [requestId])

  if (loading) return null
  if (entries.length === 0) return null

  return (
    <div style={{ marginTop: 16, borderTop: '1px solid var(--border)', paddingTop: 14 }}>
      <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 12 }}>📋 {t('request.statusHistory', 'Status History')}</div>
      <div style={{ position: 'relative', paddingInlineStart: 24 }}>
        <div style={{
          position: 'absolute', insetInlineStart: 7, top: 8,
          bottom: 8, width: 2,
          background: 'var(--border)',
        }} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {entries.map((entry, i) => {
            const isLast = i === entries.length - 1
            const color = STATUS_COLORS[entry.status] ?? 'var(--muted)'
            return (
              <div key={entry.id} style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                <div style={{
                  width: 16, height: 16, borderRadius: '50%', flexShrink: 0,
                  background: isLast ? color : 'var(--bg)',
                  border: `2px solid ${color}`,
                  marginInlineStart: -8, zIndex: 1,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 8,
                }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ fontSize: 14 }}>{STATUS_ICONS[entry.status] ?? '•'}</span>
                    <span style={{
                      fontSize: 12, fontWeight: 700, textTransform: 'capitalize',
                      color,
                    }}>
                      {t(`request.${entry.status === 'in_progress' ? 'inProgress' : entry.status}`, entry.status.replace('_', ' '))}
                    </span>
                    {isLast && (
                      <span style={{
                        fontSize: 10, padding: '1px 6px', borderRadius: 20,
                        background: color, color: '#fff', fontWeight: 700,
                      }}>{t('request.now', 'now')}</span>
                    )}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 2 }}>
                    {new Date(entry.changedAt).toLocaleString()}
                    {entry.changedBy && <> · {t('request.changedBy', 'by {{name}}', { name: entry.changedBy })}</>}
                    {i > 0 && <> · {t('request.afterPrev', '{{d}} after previous step', { d: formatDuration(new Date(entry.changedAt).getTime() - new Date(entries[i - 1].changedAt).getTime(), (k, f) => t(k, f)) })}</>}
                  </div>
                  {entry.note && (
                    <div style={{ fontSize: 12, color: 'var(--text)', marginTop: 3, fontStyle: 'italic' }}>
                      {entry.note}
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

export default function RequestDetail() {
  const { id } = useParams()
  const { t } = useTranslation()
  const { user } = useAuth()
  const [req, setReq] = useState<Request | null>(null)
  const [shop, setShop] = useState<Shop | null>(null)
  const [showThermal, setShowThermal] = useState(false)
  const [history, setHistory] = useState<Request[]>([])
  const [loadErr, setLoadErr] = useState('')
  const [showHistory, setShowHistory] = useState(false)
  const isOwner = user?.role === 'shop_owner'

  useEffect(() => {
    if (id) dataProvider.getRequest(id).then(r => {
      if (!r) { setLoadErr(t('request.notFound', 'Request not found.')); return }
      setReq(r)
      if (isOwner) {
        dataProvider.getCustomerHistory(r.customerId)
          .then(all => setHistory(all.filter(x => x.id !== id)))
          .catch(() => {})
      }
    }).catch(e => setLoadErr(e?.message || t('request.notFound', 'Request not found.')))
    dataProvider.getShop().then(setShop).catch(() => {})
  }, [id, user])

  if (loadErr) return (
    <div className="card" style={{ textAlign: 'center', padding: 32 }}>
      <p style={{ color: '#991b1b', marginBottom: 12 }}>{loadErr}</p>
      <Link to="/">{t('error.home', 'Back to home')}</Link>
    </div>
  )
  if (!req) return <div className="card">{t('common.loading', 'Loading...')}</div>

  const printReceipt = () => window.print()

  const PIPELINE: { key: string; label: string }[] = [
    { key: 'pending', label: t('request.stepSubmitted', 'Submitted') },
    { key: 'accepted', label: t('request.stepAccepted', 'Accepted') },
    { key: 'in_progress', label: t('request.stepInService', 'In Service') },
    { key: 'ready', label: t('request.stepReady', 'Ready') },
    { key: 'delivered', label: t('request.stepCompleted', 'Completed') },
  ]

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 700, margin: '0 auto' }}>
      <div className="card">
        {req.status !== 'rejected' ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 0, marginBottom: 16, overflowX: 'auto' }}>
            {PIPELINE.map((step, i) => {
              const idx = PIPELINE.findIndex(s => s.key === req.status)
              const isDone = idx >= i
              const isActive = idx === i
              return (
                <div key={step.key} style={{ display: 'flex', alignItems: 'center', flex: 1 }}>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flexShrink: 0 }}>
                    <div style={{
                      width: 26, height: 26, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: 12, fontWeight: 700,
                      background: isDone ? 'var(--cyan)' : 'transparent',
                      color: isDone ? '#0a0b11' : 'var(--muted)',
                      border: `1.5px solid ${isActive ? 'var(--cyan)' : isDone ? 'var(--cyan)' : 'var(--border)'}`,
                      boxShadow: isActive ? '0 0 10px var(--cyan)' : 'none',
                      transition: 'all .2s',
                    }}>
                      {isDone ? '✓' : `${i + 1}`}
                    </div>
                    <span style={{ fontSize: 10, marginTop: 4, color: isDone ? 'var(--cyan)' : 'var(--muted)', fontWeight: isActive ? 700 : 600, whiteSpace: 'nowrap' }}>{step.label}</span>
                  </div>
                  {i < PIPELINE.length - 1 && (
                    <div style={{ flex: 1, height: 2, minWidth: 12, margin: '0 4px', marginBottom: 16, borderRadius: 2, background: idx > i ? 'var(--cyan)' : 'var(--border)', transition: 'background .2s' }} />
                  )}
                </div>
              )
            })}
          </div>
        ) : (
          <div style={{ marginBottom: 12, padding: '10px 14px', borderRadius: 8, background: 'rgba(255,45,120,.08)', border: '1px solid rgba(255,45,120,.25)', fontSize: 13, color: '#ff6096', fontWeight: 600 }}>{t('request.rejectedMsg', 'This request was rejected.')}</div>
        )}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <h3>{t('request.requestNo', 'Request #{{id}}', { id: shortId(req.id) })}</h3>
          <span className={'badge badge-' + req.status}>{t('request.' + (req.status === 'in_progress' ? 'inProgress' : req.status), req.status.replace('_', ' '))}</span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, fontSize: 14 }}>
          <div>
            <label>{t('request.console', 'Console')}</label>
            <div style={{ marginTop: 2 }}>
              {req.consoleModel}
              {req.consoleStorageGb != null && (
                <span style={{ marginLeft: 6, color: 'var(--muted)', fontSize: 13 }}>
                  ({req.consoleStorageGb >= 1024 ? `${(req.consoleStorageGb / 1024).toFixed(0)} TB` : `${req.consoleStorageGb} GB`} total)
                </span>
              )}
            </div>
          </div>
          <div>
            <label>{t('common.type', 'Type')}</label>
            <div style={{ marginTop: 2 }}>{req.type === 'game_install' ? t('request.gameInstall') : t('request.repair')}</div>
          </div>
          <div>
            <label>{t('settings.customer', 'Customer')}</label>
            <div style={{ marginTop: 2 }}>{req.customerName}</div>
          </div>
          {isOwner && req.customerPhone && (
            <div>
              <label>{t('auth.phone', 'Phone')}</label>
              <div style={{ marginTop: 2 }}>
                <a href={`tel:${req.customerPhone}`} style={{ color: 'var(--accent-mid)', textDecoration: 'none', fontWeight: 600 }}>{req.customerPhone}</a>
              </div>
            </div>
          )}
          <div>
            <label>{t('common.date', 'Date')}</label>
            <div style={{ marginTop: 2 }}>{new Date(req.createdAt).toLocaleString()}</div>
          </div>
          {req.storageFree != null && (
            <div>
              <label>{t('request.freeAfterInstall', 'Free after install')}</label>
              <div style={{ marginTop: 2 }}>{req.storageFree} GB</div>
            </div>
          )}
        </div>

        {req.games && req.games.length > 0 && (
          <div style={{ marginTop: 12 }}>
            <label>{t('request.games', 'Games')}</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
              {req.games.map((g, i) => (
                <span key={i} style={{ background: 'var(--gradient-soft)', border: '1px solid var(--border)', borderRadius: 8, padding: '4px 10px', fontSize: 13 }}>{g}</span>
              ))}
            </div>
          </div>
        )}

        {req.issueDescription && (
          <div style={{ marginTop: 12 }}>
            <label>{t('request.issueDescription', 'Issue Description')}</label>
            <div style={{ marginTop: 4, fontSize: 14, color: 'var(--muted)' }}>{req.issueDescription}</div>
          </div>
        )}

        {req.customerNote && (
          <div style={{ marginTop: 12, padding: '10px 14px', borderRadius: 10, background: 'var(--bg-soft)', border: '1px solid var(--border)' }}>
            <label style={{ fontSize: 12, color: 'var(--muted)' }}>{t('request.customerNote', 'Customer note')}</label>
            <div style={{ fontSize: 13, marginTop: 4, lineHeight: 1.6 }}>{req.customerNote}</div>
          </div>
        )}

        <StatusTimeline requestId={req.id} />

        {isOwner && (
          <WorkDonePanel req={req} onSaved={note => setReq(r => r ? { ...r, workDoneNote: note } : r)} />
        )}

        {isOwner && <ServiceLogPanel requestId={req.id} />}

        {isOwner && <CustomerNotePanel customerId={req.customerId} />}

        {isOwner && (
          <div style={{ marginTop: 16, borderTop: '1px solid var(--border)', paddingTop: 14 }}>
            <button type="button" className="btn-ghost" style={{ fontSize: 13, padding: '5px 10px' }} onClick={() => setShowHistory(v => !v)}>
              {showHistory ? '▾' : '▸'} {t('request.customerHistory', 'Customer History')}
              {history.length > 0 && (
                <span style={{ marginLeft: 8, fontSize: 11, fontWeight: 700, background: 'var(--gradient-soft)', border: '1px solid var(--border)', borderRadius: 20, padding: '1px 8px' }}>
                  {t('request.previousVisits', '{{count}} previous visits', { count: history.length })}
                </span>
              )}
            </button>
            {showHistory && (
              <div style={{ marginTop: 10 }}>
                {history.length === 0
                  ? <div style={{ fontSize: 13, color: 'var(--muted)' }}>{t('request.firstTimeCustomer', 'First time customer.')}</div>
                  : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {history.map(h => (
                        <div key={h.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 12px', borderRadius: 8, background: 'var(--bg-soft)', border: '1px solid var(--border)', fontSize: 13 }}>
                          <span style={{ fontSize: 16 }}>{h.type === 'game_install' ? '🎮' : '🔧'}</span>
                          <div style={{ flex: 1 }}>
                            <span style={{ fontWeight: 600 }}>{h.consoleModel}</span>
                            {h.consoleStorageGb != null && (
                              <span style={{ color: 'var(--muted)', marginLeft: 6, fontSize: 12 }}>
                                {h.consoleStorageGb >= 1024 ? `${(h.consoleStorageGb / 1024).toFixed(0)} TB` : `${h.consoleStorageGb} GB`}
                              </span>
                            )}
                            {h.games && h.games.length > 0 && (
                              <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 2 }}>
                                {h.games.slice(0, 4).join(', ')}{h.games.length > 4 ? ` +${h.games.length - 4} more` : ''}
                              </div>
                            )}
                          </div>
                          <div style={{ textAlign: 'right', flexShrink: 0 }}>
                            <span className={'badge badge-' + h.status} style={{ fontSize: 11 }}>{h.status.replace('_', ' ')}</span>
                            <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 3 }}>{new Date(h.createdAt).toLocaleDateString()}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
              </div>
            )}
          </div>
        )}

        <div style={{ display: 'flex', gap: 8, marginTop: 16, flexWrap: 'wrap' }}>
          <button className="btn-ghost" onClick={() => setShowThermal(v => !v)}>
            {showThermal ? t('receipt.hide', 'Hide Receipt') : t('receipt.show', 'Show Receipt')}
          </button>
          {showThermal && <button className="btn-ghost" onClick={printReceipt}>🖨️ {t('receipt.print', 'Print Receipt')}</button>}
        </div>
      </div>

      {showThermal && shop && (
        <div className="card">
          <ThermalReceipt req={req} shop={shop} />
        </div>
      )}
    </div>
  )
}
