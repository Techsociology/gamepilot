import { normalizePhone, isValidPhone } from '../../utils/phone'
import { useTranslation } from 'react-i18next'
import type { Shop } from '../../types'

export function GeneralTab({
  shop, setShop, saveShop, handleLogo, exportBackup, exportCsv, restoreBackup,
  versions, email, setEmail, phone, setPhone,
  currentPwd, setCurrentPwd, newPwd, setNewPwd, updateAccount,
}: {
  shop: Shop
  setShop: (s: Shop) => void
  saveShop: (e?: React.FormEvent) => void
  handleLogo: (e: React.ChangeEvent<HTMLInputElement>, field: 'logo' | 'receiptLogo') => void
  exportBackup: () => void
  exportCsv: (kind: 'requests' | 'customers') => void
  restoreBackup: (e: React.ChangeEvent<HTMLInputElement>) => void
  versions: { frontend: string; backend: string } | null
  email: string
  setEmail: (v: string) => void
  phone: string
  setPhone: (v: string) => void
  currentPwd: string
  setCurrentPwd: (v: string) => void
  newPwd: string
  setNewPwd: (v: string) => void
  updateAccount: (e: React.FormEvent) => void
}) {
  const { t } = useTranslation()
  return (
    <>
      <form onSubmit={saveShop} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <h3>{t('settings.shopLogo', 'Shop Logo')}</h3>
        <p style={{ fontSize: 13, color: 'var(--muted)', marginTop: -6 }}>{t('settings.shopLogoHint', 'Shown in the app header next to your shop name.')}</p>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {shop.logo && (
            <div style={{ position: 'relative' }}>
              <img src={shop.logo} alt={t('settings.logoAlt', 'Logo')} style={{ width: 56, height: 56, objectFit: 'contain', borderRadius: 10, border: '1.5px solid var(--border)' }} />
              <button type="button" onClick={() => setShop({ ...shop, logo: undefined })}
                style={{ position: 'absolute', top: -6, right: -6, background: '#dc2626', color: '#fff', border: 'none', borderRadius: '50%', width: 20, height: 20, cursor: 'pointer', fontSize: 11 }}>×</button>
            </div>
          )}
          <input type="file" accept="image/*" onChange={e => handleLogo(e, 'logo')} style={{ width: 'auto' }} />
        </div>
        <button className="btn-gradient" type="submit">{t('common.save', 'Save')}</button>
      </form>

      <div className="card">
        <h3>{t('settings.backup', 'Backup & Restore')}</h3>
        <p style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 12 }}>{t('settings.backupHint', 'Export all shop data as JSON, or restore from a previous backup.')}</p>
        <div style={{ display: 'flex', gap: 12 }}>
          <button className="btn-gradient" type="button" onClick={exportBackup}>{t('settings.downloadBackup', 'Download Backup')}</button>
          <label style={{ display: 'inline-block', cursor: 'pointer', margin: 0 }} className="btn-ghost">
            {t('settings.restoreBackup', 'Restore Backup')}
            <input type="file" accept=".json" onChange={restoreBackup} style={{ display: 'none' }} />
          </label>
        </div>
        <p style={{ fontSize: 13, color: 'var(--muted)', margin: '16px 0 8px' }}>{t('settings.csvHint', 'Spreadsheet exports for Excel or Google Sheets. They cannot be restored — use the backup above for that.')}</p>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <button className="btn-ghost" type="button" onClick={() => exportCsv('requests')}>{t('settings.exportRequestsCsv', 'Export requests (CSV)')}</button>
          <button className="btn-ghost" type="button" onClick={() => exportCsv('customers')}>{t('settings.exportCustomersCsv', 'Export customers (CSV)')}</button>
        </div>
      </div>

      <form onSubmit={updateAccount} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <h3>{t('settings.account', 'Account')}</h3>
        <p style={{ fontSize: 13, color: 'var(--muted)', marginTop: -4 }}>{t('settings.accountHint', 'Update your login credentials. Current password required.')}</p>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div>
            <label>{t('auth.email', 'Email')}</label>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" />
          </div>
          <div>
            <label>{t('settings.phone', 'Phone')}</label>
            <input value={phone} onChange={e => setPhone(e.target.value)} placeholder="+98 912 000 0000" />
            {phone && (isValidPhone(phone)
              ? <div style={{ fontSize: 11, color: '#15803d', marginTop: 3 }}>{t('auth.savedAs', 'Will be saved as: {{phone}}', { phone: normalizePhone(phone) })}</div>
              : <div style={{ fontSize: 11, color: '#dc2626', marginTop: 3 }}>{t('auth.invalidPhone', 'Enter a valid phone number. Numbers from other countries must start with + or 00.')}</div>)}
            <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 4 }}>
              {t('settings.phoneLoginHint', 'Used for login only. Formats:')} <code style={{ fontSize: 11 }}>09140000000</code> · <code style={{ fontSize: 11 }}>+98 914 000 0000</code> · <code style={{ fontSize: 11 }}>+1 234 567 8900</code>
            </div>
          </div>
        </div>
        <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: -4 }}>{t('settings.contactRule', 'Clear a field to remove it. At least one of email or phone must stay.')}</div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div>
            <label>{t('auth.currentPassword', 'Current Password')} <span style={{ color: '#dc2626' }}>*</span></label>
            <input type="password" value={currentPwd} onChange={e => setCurrentPwd(e.target.value)} required />
          </div>
          <div>
            <label>{t('auth.newPassword', 'New Password')} <span style={{ fontWeight: 400, color: 'var(--muted)' }}>(leave blank to keep)</span></label>
            <input type="password" value={newPwd} onChange={e => setNewPwd(e.target.value)} />
          </div>
        </div>
        <button className="btn-gradient" type="submit">{t('settings.updateAccount', 'Update Account')}</button>
      </form>

      <div className="card">
        <h3>{t('settings.systemVersions', 'System Versions')}</h3>
        <p style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 12 }}>{t('settings.versionsHint', 'Current running platform software versions.')}</p>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, fontSize: 14 }}>
          <div style={{ padding: '10px 14px', borderRadius: 8, background: 'var(--bg)', border: '1px solid var(--border)' }}>
            <span style={{ color: 'var(--muted)', fontSize: 11, fontFamily: 'Share Tech Mono, monospace', display: 'block' }}>{t('settings.frontend', 'FRONTEND')}</span>
            <b style={{ fontSize: 16, color: 'var(--cyan)' }}>{versions?.frontend || __APP_VERSION__}</b>
          </div>
          <div style={{ padding: '10px 14px', borderRadius: 8, background: 'var(--bg)', border: '1px solid var(--border)' }}>
            <span style={{ color: 'var(--muted)', fontSize: 11, fontFamily: 'Share Tech Mono, monospace', display: 'block' }}>{t('settings.backendApi', 'BACKEND API')}</span>
            <b style={{ fontSize: 16, color: 'var(--violet)' }}>{versions?.backend || t('common.loadingShort', 'loading...')}</b>
          </div>
        </div>
      </div>
    </>
  )
}
