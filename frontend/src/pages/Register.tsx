import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useTranslation } from 'react-i18next'
import { normalizePhone, isValidPhone } from '../utils/phone'

type ContactMethod = 'email' | 'phone'

export default function Register() {
  const { register } = useAuth()
  const nav = useNavigate()
  const { t } = useTranslation()

  const [name, setName] = useState('')
  const [contactMethod, setContactMethod] = useState<ContactMethod>('email')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [err, setErr] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErr('')

    if (contactMethod === 'phone') {
      if (!isValidPhone(phone)) {
        setErr(t('auth.invalidPhone', 'Enter a valid phone number. Numbers from other countries must start with + or 00.'))
        return
      }
    }

    setLoading(true)
    try {
      await register({
        name,
        email: contactMethod === 'email' ? email : undefined,
        phone: contactMethod === 'phone' ? normalizePhone(phone) : undefined,
        password,
      })
      nav('/')
    } catch (e: any) {
      setErr(e.message)
    } finally {
      setLoading(false)
    }
  }

  const phonePreview = phone && contactMethod === 'phone' && isValidPhone(phone)
    ? normalizePhone(phone)
    : null

  return (
    <div style={{ maxWidth: 420, margin: '40px auto' }} className="card">
      <h2 className="brand-gradient" style={{ fontSize: 28, textAlign: 'center', marginBottom: 6 }}>GamePilot</h2>
      <h3 style={{ textAlign: 'center', marginBottom: 18 }}>{t('auth.registerTitle')}</h3>

      <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>

        <div>
          <label>{t('auth.name')}</label>
          <input
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder={t('auth.namePlaceholder', 'Your full name')}
            required
          />
        </div>

        <div>
          <label style={{ display: 'block', marginBottom: 6 }}>{t('auth.contactMethod', 'Sign in with')}</label>
          <div style={{ display: 'flex', gap: 8 }}>
            {(['email', 'phone'] as const).map(m => (
              <button
                key={m}
                type="button"
                onClick={() => setContactMethod(m)}
                style={{
                  flex: 1, padding: '6px 0', borderRadius: 8, border: '2px solid',
                  borderColor: contactMethod === m ? 'var(--accent-mid)' : 'var(--border)',
                  background: contactMethod === m ? 'var(--gradient-soft)' : 'transparent',
                  color: 'var(--text)', cursor: 'pointer', fontSize: 13,
                }}
              >
                {m === 'email' ? t('auth.email', 'Email') : t('auth.phone', 'Phone')}
              </button>
            ))}
          </div>
        </div>

        {contactMethod === 'email' ? (
          <div>
            <label>{t('auth.email', 'Email')}</label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              required
            />
          </div>
        ) : (
          <div>
            <label>{t('auth.phone', 'Phone number')}</label>
            <input
              type="tel"
              value={phone}
              onChange={e => setPhone(e.target.value)}
              placeholder="09140000000  or  +98 914 000 0000"
              autoComplete="tel"
              required
              dir="ltr"
            />
            <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 3 }}>{t('auth.phoneHint', 'Numbers from other countries must start with + or 00.')}</div>
            {phonePreview && (
              <div style={{ fontSize: 11, color: '#16a34a', marginTop: 3 }}>
                {t('auth.savedAs', 'Will be saved as: {{phone}}', { phone: phonePreview })}
              </div>
            )}
            {phone && !phonePreview && (
              <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 3 }}>
                Accepted: 09140000000 · +989140000000 · +98 914 000 0000
              </div>
            )}
          </div>
        )}

        <div>
          <label>{t('auth.password')}</label>
          <input
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            autoComplete="new-password"
            required
          />
        </div>

        {err && <div style={{ color: '#dc2626', fontSize: 13 }}>{err}</div>}

        <button className="btn-gradient" type="submit" disabled={loading}>
          {loading ? '...' : t('auth.registerBtn')}
        </button>
      </form>

      <div style={{ textAlign: 'center', marginTop: 14, fontSize: 13, color: 'var(--muted)' }}>
        {t('auth.hasAccount')} <Link to="/login">{t('auth.loginLink')}</Link>
      </div>
    </div>
  )
}
