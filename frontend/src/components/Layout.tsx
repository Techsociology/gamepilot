import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useShop } from '../context/ShopContext'
import { useTheme } from '../context/ThemeContext'
import { useTranslation } from 'react-i18next'
import { setLanguage, languages } from '../i18n/config'

export function Layout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth()
  const { shop, shopLoading } = useShop()
  const { theme, toggle } = useTheme()
  const { t, i18n } = useTranslation()
  const nav = useNavigate()
  const location = useLocation()
  const isShop = user?.role === 'shop_owner'

  return (
    <div>
      <div className="aurora"><span /><span /><span /></div>
      <header style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '12px 20px', borderBottom: '1.5px solid var(--border)',
        background: theme === 'dark' ? 'rgba(13,12,26,.82)' : 'rgba(255,255,255,.75)',
        backdropFilter: 'blur(12px)',
        position: 'sticky', top: 0, zIndex: 10,
      }}>
        <Link to="/" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 10 }}>
          {isShop && shopLoading ? (
            <>
              <div className="skeleton-pulse" style={{ width: 36, height: 36, borderRadius: 8 }} />
              <div className="skeleton-pulse" style={{ width: 110, height: 20, borderRadius: 4 }} />
            </>
          ) : (
            <>
              {shop?.logo && (
                <img
                  src={shop.logo}
                  alt={t('layout.shopLogo', 'Shop logo')}
                  style={{
                    width: 36, height: 36, objectFit: 'contain',
                    borderRadius: 8, border: '1.5px solid var(--border)',
                    background: 'var(--bg-soft)',
                  }}
                />
              )}
              <span style={{ fontSize: 22 }} className="brand-gradient">
                {shop?.name || 'GamePilot'}
              </span>
            </>
          )}
        </Link>

        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          {languages.length > 1 && (
            <select
              value={i18n.language}
              onChange={e => setLanguage(e.target.value)}
              style={{ width: 'auto', padding: '6px 8px', fontSize: 13 }}
            >
              {languages.map(l => (
                <option key={l.code} value={l.code}>{l.label}</option>
              ))}
            </select>
          )}
          <button className="btn-ghost" onClick={toggle} style={{ padding: '6px 10px' }}>
            {theme === 'dark' ? '☀️' : '🌙'}
          </button>
          {user ? (
            <>
              {!isShop && (
                <Link to="/new-request" className="btn-gradient" style={{ textDecoration: 'none', fontSize: 13 }}>
                  {t('request.newRequest')}
                </Link>
              )}
              <span style={{ fontSize: 13, color: 'var(--muted)' }}>{user.name}</span>
              <button className="btn-ghost" style={{ fontSize: 13 }} onClick={() => { logout(); nav('/login') }}>
                {t('nav.logout')}
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn-ghost" style={{ textDecoration: 'none', fontSize: 13 }}>{t('nav.login')}</Link>
              <Link to="/register" className="btn-gradient" style={{ textDecoration: 'none', fontSize: 13 }}>{t('nav.register')}</Link>
            </>
          )}
        </div>
      </header>

      {isShop && user && (
        <nav style={{
          display: 'flex', gap: 4, padding: '8px 20px', flexWrap: 'wrap',
          borderBottom: '1.5px solid var(--border)',
          background: theme === 'dark' ? 'rgba(22,20,42,.7)' : 'rgba(248,247,255,.85)',
        }}>
          {[
            { to: '/shop', label: t('nav.dashboard') },
            { to: '/shop/games', label: t('shop.games', 'Games') },
            { to: '/shop/reports', label: t('nav.reports', 'Reports') },
            { to: '/shop/settings/general', label: t('settings.tabGeneral', 'General') },
            { to: '/shop/settings/consoles', label: t('settings.tabConsoles', 'Console Models & Storage') },
            { to: '/shop/settings/receipt', label: t('settings.tabReceipt', 'Receipt Customization') },
            { to: '/shop/settings/users', label: t('settings.tabUsers', 'Manage Users') },
          ].map(item => {
            const isActive = location.pathname === item.to
            return (
              <Link
                key={item.to}
                to={item.to}
                style={{
                  textDecoration: 'none',
                  color: isActive ? 'var(--cyan)' : 'var(--text)',
                  padding: '6px 14px', borderRadius: 8, fontSize: 13, fontWeight: 700,
                  background: isActive ? 'var(--gradient-soft)' : 'transparent',
                  border: isActive ? '1px solid var(--border-glow)' : '1px solid transparent',
                  transition: 'all .16s ease',
                }}
              >
                {item.label}
              </Link>
            )
          })}
        </nav>
      )}

      <main style={{ maxWidth: 1100, margin: '0 auto', padding: 24 }}>{children}</main>

      <footer style={{
        textAlign: 'center', padding: 20, color: 'var(--muted)', fontSize: 12,
        borderTop: '1.5px solid var(--border)', marginTop: 40,
      }}>
        {shop?.name || 'GamePilot'} · {t('layout.poweredBy', 'Powered by')} <span className="brand-gradient">GamePilot</span>
      </footer>
    </div>
  )
}
