import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { dataProvider } from '../data'
import type { Request } from '../types'
import { useTranslation } from 'react-i18next'
import { shortId } from '../utils/shortId'
import { PASSWORD_MIN_LENGTH } from '../../../shared/constants'

function ChangePasswordModal({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation()
  const { updateSession } = useAuth()
  const [currentPwd, setCurrentPwd] = useState('')
  const [newPwd, setNewPwd] = useState('')
  const [confirmPwd, setConfirmPwd] = useState('')
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(''); setMsg('')
    if (newPwd !== confirmPwd) { setErr(t('settings.passwordsDontMatch', 'New passwords do not match.')); return }
    if (newPwd.length < PASSWORD_MIN_LENGTH) { setErr(t('auth.passwordTooShort', 'New password must be at least {{min}} characters.', { min: PASSWORD_MIN_LENGTH })); return }
    try {
      const r = await dataProvider.updateAccount(currentPwd, newPwd)
      // Keep the device signed in with the new token.
      if (r) updateSession(r.user ?? {}, r.token)
      setMsg(t('settings.passwordUpdated', 'Password updated successfully.'))
      setCurrentPwd(''); setNewPwd(''); setConfirmPwd('')
      setTimeout(onClose, 1800)
    } catch (e: any) { setErr(e.message) }
  }

  const onBackdrop = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) onClose()
  }

  return (
    <div
      onClick={onBackdrop}
      style={{
        position: 'fixed', inset: 0, zIndex: 1000,
        background: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(2px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16,
      }}
    >
      <div className="card" style={{ width: '100%', maxWidth: 400, position: 'relative' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h3 style={{ margin: 0 }}>{t('settings.changePassword', 'Change Password')}</h3>
          <button
            type="button"
            onClick={onClose}
            style={{ background: 'none', border: 'none', fontSize: 20, cursor: 'pointer', color: 'var(--muted)', lineHeight: 1 }}
          >×</button>
        </div>
        <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div>
            <label>{t('auth.currentPassword', 'Current password')} <span style={{ color: '#dc2626' }}>*</span></label>
            <input type="password" value={currentPwd} onChange={e => setCurrentPwd(e.target.value)} required autoFocus />
          </div>
          <div>
            <label>{t('auth.newPassword', 'New password')} <span style={{ color: '#dc2626' }}>*</span></label>
            <input type="password" value={newPwd} onChange={e => setNewPwd(e.target.value)} required />
          </div>
          <div>
            <label>{t('auth.confirmNewPassword', 'Confirm new password')} <span style={{ color: '#dc2626' }}>*</span></label>
            <input type="password" value={confirmPwd} onChange={e => setConfirmPwd(e.target.value)} required />
          </div>
          {err && <div style={{ color: '#dc2626', fontSize: 13 }}>{err}</div>}
          {msg && <div style={{ color: '#166534', fontSize: 13 }}>{msg}</div>}
          <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
            <button className="btn-gradient" type="submit" style={{ flex: 1 }}>{t('settings.updateAccount', 'Update')}</button>
            <button type="button" className="btn-ghost" onClick={onClose}>{t('common.cancel', 'Cancel')}</button>
          </div>
        </form>
      </div>
    </div>
  )
}

function StatusBadge({ s }: { s: string }) {
  return <span className={'badge badge-' + s}>{s.replace('_', ' ')}</span>
}

function StorageBar({ free, total }: { free?: number | null; total?: number | null }) {
  if (free == null || !total) return null
  const used = total - free
  const pct = Math.min(100, (used / total) * 100)
  return (
    <div style={{ marginTop: 4 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--muted)', marginBottom: 2 }}>
        <span>{used} GB used</span>
        <span>{free} GB free / {total} GB</span>
      </div>
      <div style={{ height: 5, borderRadius: 3, background: 'var(--border)', overflow: 'hidden' }}>
        <div style={{ height: '100%', width: pct + '%', background: pct > 80 ? '#dc2626' : 'var(--gradient)', borderRadius: 3, transition: 'width .3s' }} />
      </div>
    </div>
  )
}

export default function CustomerDashboard() {
  const { user } = useAuth()
  const { t } = useTranslation()
  const [reqs, setReqs] = useState<Request[]>([])
  const [showPwdModal, setShowPwdModal] = useState(false)
  const [loadErr, setLoadErr] = useState('')

  useEffect(() => {
    dataProvider.getRequests().then(all => setReqs(all.filter(r => r.customerId === user?.id))).catch(e => setLoadErr(e?.message || ''))
  }, [user])

  if (!user) return (
    <div className="card" style={{ textAlign: 'center', padding: 40 }}>
      <p style={{ marginBottom: 16, color: 'var(--muted)' }}>{t('request.loginToView', 'Please log in to view your requests.')}</p>
      <Link to="/login" className="btn-gradient" style={{ textDecoration: 'none' }}>{t('nav.login')}</Link>
    </div>
  )

  return (
    <div>
      {showPwdModal && <ChangePasswordModal onClose={() => setShowPwdModal(false)} />}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h2>{t('request.yourRequests', 'Your Requests')}</h2>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            className="btn-ghost"
            style={{ fontSize: 13 }}
            onClick={() => setShowPwdModal(true)}
          >
            {t('settings.changePassword', 'Change Password')}
          </button>
          <Link to="/new-request" className="btn-gradient" style={{ textDecoration: 'none' }}>{t('request.newRequest')}</Link>
        </div>
      </div>

      {loadErr && <div className="card" style={{ color: '#991b1b' }}>{loadErr}</div>}
      {reqs.length === 0 && !loadErr && (
        <div className="card" style={{ color: 'var(--muted)', textAlign: 'center', padding: 40 }}>{t('request.noRequestsYet', 'No requests yet. Create your first one!')}</div>
      )}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {reqs.map(r => (
          <div key={r.id} className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 700, fontSize: 15 }}>
                {r.consoleModel}
                {r.consoleStorageGb && (
                  <span style={{ marginLeft: 8, fontWeight: 400, color: 'var(--muted)', fontSize: 13 }}>
                    {r.consoleStorageGb >= 1024
                      ? `${(r.consoleStorageGb / 1024).toFixed(0)} TB`
                      : `${r.consoleStorageGb} GB`}
                  </span>
                )}
                <span style={{ marginLeft: 8, fontWeight: 400, color: 'var(--muted)', fontSize: 13 }}>
                  · {r.type === 'game_install' ? t('request.gameInstall') : t('request.repair')}
                </span>
              </div>
              <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>
                {new Date(r.createdAt).toLocaleString()} · #{shortId(r.id)}
              </div>
              {r.games && r.games.length > 0 && (
                <div style={{ fontSize: 13, marginTop: 4 }}>🎮 {r.games.join(', ')}</div>
              )}
              {r.issueDescription && (
                <div style={{ fontSize: 13, marginTop: 4, color: 'var(--muted)' }}>{r.issueDescription}</div>
              )}
              <StorageBar free={r.storageFree} total={r.consoleStorageGb} />
            </div>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexShrink: 0 }}>
              <StatusBadge s={r.status} />
              <Link to={'/request/' + r.id} className="btn-ghost" style={{ textDecoration: 'none', fontSize: 13 }}>{t('common.view', 'View')}</Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
