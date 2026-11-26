import { useTranslation } from 'react-i18next'
import type { ShopUser } from '../../data/DataProvider'

export function UsersTab({
  shopUsers, usersErr, tempPwdFor, setTempPwdFor, handleResetPassword, handleDeleteUser,
}: {
  shopUsers: ShopUser[] | null
  usersErr: string
  tempPwdFor: { userId: string; password: string } | null
  setTempPwdFor: (v: { userId: string; password: string } | null) => void
  handleResetPassword: (userId: string) => void
  handleDeleteUser: (userId: string) => void
}) {
  const { t } = useTranslation()
  return (
    <div className="card">
      <h3>{t('settings.tabUsers', 'Manage Users')}</h3>
      <p style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 12 }}>
        {t('settings.usersHint', "All registered customers. Reset a password or remove an account.")}
      </p>
      {usersErr && <p style={{ color: '#dc2626', fontSize: 13, marginBottom: 10 }}>{usersErr}</p>}
      {tempPwdFor && (
        <div style={{ padding: '10px 14px', borderRadius: 8, background: 'var(--bg)', border: '1px solid var(--cyan)', marginBottom: 12, fontSize: 13 }}>
          {t('settings.tempPassword', 'New temporary password')}: <b style={{ fontFamily: 'Share Tech Mono, monospace' }}>{tempPwdFor.password}</b>
          <div style={{ color: 'var(--muted)', marginTop: 4 }}>{t('settings.tempPasswordHint', 'Shown once — share it with the customer directly, then close this.')}</div>
          <button className="btn-ghost" type="button" style={{ marginTop: 8 }} onClick={() => setTempPwdFor(null)}>{t('common.close', 'Close')}</button>
        </div>
      )}
      {!shopUsers ? (
        <p style={{ fontSize: 13, color: 'var(--muted)' }}>{t('common.loading', 'Loading users...')}</p>
      ) : shopUsers.length === 0 ? (
        <p style={{ fontSize: 13, color: 'var(--muted)' }}>{t('settings.noCustomerAccounts', 'No customer accounts yet.')}</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {shopUsers.map(u => (
            <div key={u.id} style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12,
              padding: '10px 14px', borderRadius: 8, background: 'var(--bg)', border: '1px solid var(--border)',
            }}>
              <div>
                <b style={{ fontSize: 14 }}>{u.name}</b>
                <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                  {u.email || u.phone || t('settings.noContact', 'no contact on file')} · {u.requestCount} {u.requestCount === 1 ? t('settings.request', 'request') : t('settings.requests', 'requests')}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
                <button className="btn-ghost" type="button" onClick={() => handleResetPassword(u.id)}>{t('settings.resetPassword', 'Reset Password')}</button>
                <button className="btn-ghost" type="button" style={{ color: '#dc2626' }} onClick={() => handleDeleteUser(u.id)}>{t('common.delete', 'Delete')}</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
