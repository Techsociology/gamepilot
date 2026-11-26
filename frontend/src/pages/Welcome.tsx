import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { dataProvider } from '../data'
import { useShop } from '../context/ShopContext'
import { BUILTIN_CONSOLES } from '../types'
import type { Shop } from '../types'
import { imageToDataUrl } from '../utils/image'
import { languages } from '../i18n/config'
import { ConsoleStorageEditor } from './settings/ConsoleStorageEditor'

const STEPS = ['shop', 'consoles', 'receipt'] as const

/** Guided setup; each step saves automatically. */
export default function Welcome() {
  const nav = useNavigate()
  const { t } = useTranslation()
  const { refreshShop } = useShop()

  const [step, setStep] = useState(0)
  const [shop, setShop] = useState<Shop | null>(null)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  const [address, setAddress] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [logo, setLogo] = useState<string | null>(null)
  const [language, setLanguage] = useState('')
  const [enabled, setEnabled] = useState<Record<string, boolean>>({})
  const [storage, setStorage] = useState<Record<string, number[]>>({})
  const [custom, setCustom] = useState<string[]>([])
  const [newModel, setNewModel] = useState('')
  const [tagline, setTagline] = useState('')
  const [footer, setFooter] = useState('')

  useEffect(() => {
    dataProvider.getShop().then((s: Shop) => {
      setShop(s)
      setAddress(s.address ?? ''); setPhone(s.phone ?? ''); setEmail(s.email ?? '')
      setLogo(s.receiptLogo ?? null); setLanguage(s.receiptConfig?.language ?? '')
      const hidden = s.hiddenBuiltinConsoles ?? []
      setEnabled(Object.fromEntries(BUILTIN_CONSOLES.map(m => [m, !hidden.includes(m)])))
      setStorage(Object.fromEntries(BUILTIN_CONSOLES.map(m => [m, s.consoleStorageMap?.[m] ?? []])))
      setCustom(s.customConsoleModels ?? [])
      setTagline(s.receiptTagline ?? ''); setFooter(s.receiptFooter ?? '')
    }).catch((e: any) => setErr(e.message))
  }, [])

  const save = async (patch: Partial<Shop>): Promise<boolean> => {
    setBusy(true); setErr('')
    try { await dataProvider.updateShop(patch); return true }
    catch (e: any) { setErr(e.message); return false }
    finally { setBusy(false) }
  }

  const finish = async () => { await refreshShop(); nav('/shop', { replace: true }) }
  const next = async (saveFirst: boolean) => {
    if (!shop) return
    if (saveFirst) {
      let ok = true
      if (step === 0) {
        ok = await save({
          address, phone, email, receiptLogo: logo,
          receiptConfig: { ...(shop.receiptConfig ?? {}), language: language || undefined },
        })
      } else if (step === 1) {
        const map: Record<string, number[]> = {}
        for (const m of [...BUILTIN_CONSOLES.filter(m => enabled[m]), ...custom]) map[m] = storage[m] ?? []
        ok = await save({
          hiddenBuiltinConsoles: BUILTIN_CONSOLES.filter(m => !enabled[m]),
          customConsoleModels: custom,
          consoleStorageMap: map,
        })
      } else {
        ok = await save({ receiptTagline: tagline, receiptFooter: footer })
      }
      if (!ok) return
    }
    if (step === STEPS.length - 1) await finish()
    else setStep(step + 1)
  }

  const onLogo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    if (!f) return
    try { setLogo(await imageToDataUrl(f, 512)); setErr('') } catch (x: any) { setErr(x.message) }
  }

  const addCustom = () => {
    const m = newModel.trim()
    if (!m || custom.includes(m) || (BUILTIN_CONSOLES as readonly string[]).includes(m)) { setNewModel(''); return }
    setCustom([...custom, m]); setNewModel('')
  }

  if (!shop) return (
    <div className="card" style={{ maxWidth: 560, margin: '48px auto' }}>
      {err ? <div style={{ color: '#dc2626' }}>{err}</div> : t('common.loading', 'Loading…')}
    </div>
  )

  const models = [...BUILTIN_CONSOLES.filter(m => enabled[m]), ...custom]

  return (
    <div style={{ maxWidth: 620, margin: '32px auto', display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ textAlign: 'center' }}>
        <h2 className="brand-gradient" style={{ fontSize: 26, marginBottom: 4 }}>{t('welcome.title', 'Welcome! Let’s set up your shop')}</h2>
        <div style={{ fontSize: 13, color: 'var(--muted)' }}>{t('welcome.subtitle', 'Takes about two minutes. You can skip anything and change it later in Settings.')}</div>
      </div>

      <div style={{ display: 'flex', gap: 8, justifyContent: 'center', alignItems: 'center', fontSize: 12 }}>
        {STEPS.map((s, i) => (
          <span key={s} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: i === step ? 700 : 400, color: i <= step ? 'var(--text)' : 'var(--muted)' }}>
            <span style={{ width: 22, height: 22, borderRadius: '50%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: i <= step ? 'var(--gradient-soft)' : 'transparent', border: '1.5px solid var(--border)' }}>{i + 1}</span>
            {t('welcome.step_' + s, s === 'shop' ? 'Your shop' : s === 'consoles' ? 'Consoles' : 'Receipt')}
            {i < STEPS.length - 1 && <span style={{ color: 'var(--muted)' }}>›</span>}
          </span>
        ))}
      </div>

      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {step === 0 && (
          <>
            <h3>{t('welcome.shopTitle', 'Your shop details')}</h3>
            <p style={{ fontSize: 13, color: 'var(--muted)', marginTop: -8 }}>{t('welcome.shopHint', 'These appear on the receipts you print for customers.')}</p>
            <div>
              <label>{t('settings.address', 'Address')}</label>
              <input value={address} onChange={e => setAddress(e.target.value)} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div>
                <label>{t('settings.phone', 'Phone')}</label>
                <input value={phone} onChange={e => setPhone(e.target.value)} placeholder="+98 912 000 0000" />
              </div>
              <div>
                <label>{t('settings.shopEmail', 'Shop Email')}</label>
                <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="contact@yourshop.com" />
              </div>
            </div>
            <div>
              <label>{t('settings.receiptLogo', 'Receipt logo')}</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                {logo && <img src={logo} alt={t('settings.receiptLogoAlt', 'Receipt logo')} style={{ height: 48, maxWidth: 140, objectFit: 'contain', background: '#fff', borderRadius: 6, padding: 4 }} />}
                <input type="file" accept="image/*" onChange={onLogo} />
                {logo && <button type="button" className="btn-ghost" onClick={() => setLogo(null)}>{t('common.remove', 'Remove')}</button>}
              </div>
            </div>
            <div>
              <label>{t('settings.receiptLanguage', 'Receipt language')}</label>
              <select value={language} onChange={e => setLanguage(e.target.value)}>
                <option value="">{t('settings.receiptLanguageAuto', 'Follow app language')}</option>
                {languages.map(l => <option key={l.code} value={l.code}>{l.label}</option>)}
              </select>
            </div>
          </>
        )}

        {step === 1 && (
          <>
            <h3>{t('welcome.consolesTitle', 'Consoles you service')}</h3>
            <p style={{ fontSize: 13, color: 'var(--muted)', marginTop: -8 }}>
              {t('welcome.consolesHint', 'Untick models you don’t service. Storage sizes are what customers choose from — we filled in the usual factory sizes; add the upgrades you offer.')}
            </p>
            {BUILTIN_CONSOLES.map(m => (
              <div key={m} style={{ borderTop: '1px solid var(--border)', paddingTop: 10 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600, margin: 0 }}>
                  <input type="checkbox" style={{ width: 'auto' }} checked={!!enabled[m]} onChange={e => setEnabled({ ...enabled, [m]: e.target.checked })} />
                  {m}
                </label>
                {enabled[m] && (
                  <div style={{ marginTop: 8, marginInlineStart: 24 }}>
                    <ConsoleStorageEditor options={storage[m] ?? []} onChange={o => setStorage({ ...storage, [m]: o })} />
                  </div>
                )}
              </div>
            ))}
            {custom.map(m => (
              <div key={m} style={{ borderTop: '1px solid var(--border)', paddingTop: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
                  {m}
                  <button type="button" className="btn-ghost" style={{ padding: '2px 8px', fontSize: 12 }} onClick={() => setCustom(custom.filter(x => x !== m))}>{t('common.remove', 'Remove')}</button>
                </div>
                <div style={{ marginTop: 8, marginInlineStart: 24 }}>
                  <ConsoleStorageEditor options={storage[m] ?? []} onChange={o => setStorage({ ...storage, [m]: o })} />
                </div>
              </div>
            ))}
            <div style={{ borderTop: '1px solid var(--border)', paddingTop: 10 }}>
              <label>{t('welcome.otherConsole', 'Another console model')}</label>
              <div style={{ display: 'flex', gap: 8 }}>
                <input value={newModel} onChange={e => setNewModel(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addCustom() } }}
                  placeholder={t('settings.modelPlaceholder', 'e.g. PS5 Fat (CFI-1000A)')} />
                <button type="button" className="btn-ghost" onClick={addCustom}>{t('common.add', 'Add')}</button>
              </div>
            </div>
            {models.length > 0 && models.some(m => (storage[m] ?? []).length === 0) && (
              <div style={{ color: '#b45309', fontSize: 13 }}>{t('welcome.noStorage', 'Models without storage sizes can’t use the free-space check. You can add sizes any time in Settings → Consoles.')}</div>
            )}
            {models.length === 0 && <div style={{ color: '#b45309', fontSize: 13 }}>{t('welcome.noModels', 'No models selected — customers will not be able to start a request.')}</div>}
          </>
        )}

        {step === 2 && (
          <>
            <h3>{t('welcome.receiptTitle', 'Your receipt')}</h3>
            <p style={{ fontSize: 13, color: 'var(--muted)', marginTop: -8 }}>{t('welcome.receiptHint', 'A short message at the bottom of every receipt. The full layout can be rearranged later in Settings → Receipt.')}</p>
            <div>
              <label>{t('settings.receiptTagline', 'Tagline')}</label>
              <input value={tagline} onChange={e => setTagline(e.target.value)} placeholder={t('settings.taglinePlaceholder', 'Thank you for choosing us!')} />
            </div>
            <div>
              <label>{t('settings.footerText', 'Footer Text')}</label>
              <input value={footer} onChange={e => setFooter(e.target.value)} placeholder={`— ${shop.name} —`} />
            </div>
            <div style={{ border: '1px dashed var(--border)', borderRadius: 8, padding: 14, textAlign: 'center', fontSize: 13, background: '#fff', color: '#111' }}>
              {logo && <img src={logo} alt="" style={{ height: 40, objectFit: 'contain', marginBottom: 6 }} />}
              <div style={{ fontWeight: 700 }}>{shop.name}</div>
              {(address || phone) && <div style={{ fontSize: 11, color: '#555' }}>{[address, phone].filter(Boolean).join(' · ')}</div>}
              <div style={{ margin: '8px 0', color: '#999' }}>— — — — — —</div>
              <div style={{ color: '#555' }}>{t('welcome.previewBody', '(request details)')}</div>
              <div style={{ margin: '8px 0', color: '#999' }}>— — — — — —</div>
              {tagline && <div>{tagline}</div>}
              <div style={{ fontSize: 11, color: '#555' }}>{footer || `— ${shop.name} —`}</div>
            </div>
          </>
        )}

        {err && <div style={{ color: '#dc2626', fontSize: 13 }}>{err}</div>}

        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, marginTop: 4 }}>
          <div>
            {step > 0 && <button type="button" className="btn-ghost" disabled={busy} onClick={() => { setErr(''); setStep(step - 1) }}>{t('welcome.back', 'Back')}</button>}
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn-ghost" disabled={busy} onClick={() => next(false)}>{t('welcome.skip', 'Skip')}</button>
            <button type="button" className="btn-gradient" disabled={busy} onClick={() => next(true)}>
              {step === STEPS.length - 1 ? t('welcome.finish', 'Finish & open shop') : t('welcome.next', 'Save & continue')}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
