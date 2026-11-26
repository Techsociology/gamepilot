import { useState, useEffect } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useTranslation } from 'react-i18next'
import { normalizePhone, isValidPhone } from '../utils/phone'
import { dataProvider } from '../data'

export default function Login() {
  const { login } = useAuth()
  const nav = useNavigate()
  const { t } = useTranslation()
  const [params] = useSearchParams()
  const expired = params.get('expired') === '1'
  const [identifier, setIdentifier] = useState('')

  useEffect(() => {
    dataProvider.getSetupStatus().then(s => {
      if (s.needsSetup) nav('/setup', { replace: true })
    }).catch(() => {})
  }, [])
  const [password, setPassword] = useState('')
  const [err, setErr] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(''); setLoading(true)
    try {
      const normalizedIdentifier = !identifier.includes('@') && isValidPhone(identifier)
        ? normalizePhone(identifier)
        : identifier
      await login(normalizedIdentifier, password)
      nav('/')
    } catch (e: any) {
      setErr(e.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ maxWidth: 420, margin: '40px auto' }} className="card">
      <h2 className="brand-gradient" style={{ fontSize: 28, textAlign: 'center', marginBottom: 6 }}>GamePilot</h2>
      <h3 style={{ textAlign: 'center', marginBottom: 18 }}>{t('auth.loginTitle')}</h3>
      <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div>
          <label>{t('auth.emailOrPhone', 'Email or Phone')}</label>
          <input
            value={identifier}
            onChange={e => setIdentifier(e.target.value)}
            placeholder="you@example.com or +1234567890"
            autoComplete="username"
          />
        </div>
        <div>
          <label>{t('auth.password')}</label>
          <input
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            autoComplete="current-password"
          />
        </div>
        {expired && !err && <div style={{ color: 'var(--muted)', fontSize: 13 }}>{t('auth.sessionExpired', 'Your session expired. Please log in again.')}</div>}
        {err && <div style={{ color: '#dc2626', fontSize: 13 }}>{err}</div>}
        <button className="btn-gradient" type="submit" disabled={loading}>
          {loading ? '...' : t('auth.loginBtn')}
        </button>
      </form>
      <div style={{ textAlign: 'center', marginTop: 14, fontSize: 13, color: 'var(--muted)' }}>
        {t('auth.noAccount')} <Link to="/register">{t('auth.signUpLink')}</Link>
      </div>
    </div>
  )
}
