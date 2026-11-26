import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useTranslation } from 'react-i18next'
import { dataProvider } from '../data'
import { PASSWORD_MIN_LENGTH } from '../../../shared/constants'

export default function Setup() {
  const nav = useNavigate()
  const { setSession } = useAuth()
  const { t } = useTranslation()

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [shopName, setShopName] = useState('')
  const [err, setErr] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    dataProvider.getSetupStatus().then(s => {
      if (!s.needsSetup) nav('/login', { replace: true })
    }).catch(() => {})
  }, [])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErr('')
    if (!email && !phone) { setErr(t('setup.needContact', 'Provide an email or phone number.')); return }
    setLoading(true)
    try {
      const r = await dataProvider.setup({ name, email: email || undefined, phone: phone || undefined, password, shopName })
      setSession(r.user, r.token)
      nav('/welcome', { replace: true })
    } catch (e: any) {
      setErr(e.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ maxWidth: 460, margin: '48px auto' }} className="card">
      <h2 className="brand-gradient" style={{ fontSize: 28, textAlign: 'center', marginBottom: 4 }}>GamePilot</h2>
      <p style={{ textAlign: 'center', color: 'var(--muted)', marginBottom: 24, fontSize: 14 }}>
        {t('setup.subtitle', 'First-time setup — create your owner account')}
      </p>

      <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <fieldset style={{ border: '1px solid var(--border)', borderRadius: 8, padding: '12px 16px', marginBottom: 4 }}>
          <legend style={{ fontSize: 12, color: 'var(--muted)', padding: '0 4px' }}>{t('setup.shop', 'Shop')}</legend>
          <div>
            <label>{t('setup.shopName', 'Shop name')}</label>
            <input
              value={shopName}
              onChange={e => setShopName(e.target.value)}
              placeholder={t('setup.shopNamePlaceholder', 'PlayStation Care Center')}
              required
            />
          </div>
        </fieldset>

        <fieldset style={{ border: '1px solid var(--border)', borderRadius: 8, padding: '12px 16px' }}>
          <legend style={{ fontSize: 12, color: 'var(--muted)', padding: '0 4px' }}>{t('setup.ownerAccount', 'Owner account')}</legend>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div>
              <label>{t('setup.fullName', 'Full name')}</label>
              <input
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder={t('setup.namePlaceholder', 'Your name')}
                required
              />
            </div>
            <div>
              <label>{t('auth.email', 'Email')}</label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="owner@example.com"
                autoComplete="email"
              />
            </div>
            <div>
              <label>{t('auth.phone', 'Phone')} <span style={{ color: 'var(--muted)', fontWeight: 400 }}>{t('setup.phoneOptional', '(optional if email set)')}</span></label>
              <input
                type="tel"
                value={phone}
                onChange={e => setPhone(e.target.value)}
                placeholder="+98 912 000 0000"
                autoComplete="tel"
              />
            </div>
            <div>
              <label>{t('auth.password', 'Password')}</label>
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder={t('setup.passwordPlaceholder', 'At least {{min}} characters', { min: PASSWORD_MIN_LENGTH })}
                autoComplete="new-password"
                required
                minLength={PASSWORD_MIN_LENGTH}
              />
            </div>
          </div>
        </fieldset>

        {err && <div style={{ color: '#dc2626', fontSize: 13 }}>{err}</div>}

        <button className="btn-gradient" type="submit" disabled={loading || !name || !password || !shopName}>
          {loading ? t('setup.settingUp', 'Setting up…') : t('setup.submit', 'Create account & open shop')}
        </button>
      </form>
    </div>
  )
}
