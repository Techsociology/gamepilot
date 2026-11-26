import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { dataProvider } from '../data'
import { useAuth } from '../context/AuthContext'
import { useShop } from '../context/ShopContext'
import { BUILTIN_CONSOLES } from '../types'
import { platformOfModel, isOfferedOn, sizeOn } from '../utils/platforms'
import { useTranslation } from 'react-i18next'

export default function NewRequest() {
  const { user } = useAuth()
  const nav = useNavigate()
  const { t } = useTranslation()
  const { shop, catalog } = useShop()
  const [models, setModels] = useState<string[]>(BUILTIN_CONSOLES)
  const [consoleModel, setConsoleModel] = useState(BUILTIN_CONSOLES[0])
  const [consoleStorageGb, setConsoleStorageGb] = useState<number | null>(null)
  const [consoleType, setConsoleType] = useState<'jailbroken' | 'psn_original'>('jailbroken')
  const [type, setType] = useState<'game_install' | 'repair'>('game_install')
  const [gamesText, setGamesText] = useState('')
  const [selectedGames, setSelectedGames] = useState<string[]>([])
  const [issue, setIssue] = useState('')
  const [customerNote, setCustomerNote] = useState('')
  const [err, setErr] = useState('')

  useEffect(() => {
    if (!shop) return
    const hidden = shop.hiddenBuiltinConsoles ?? []
    const visibleBuiltins = BUILTIN_CONSOLES.filter(m => !hidden.includes(m))
    const allModels = [...visibleBuiltins, ...(shop.customConsoleModels || [])]
    setModels(allModels)
    // Replace hidden models to keep selection in sync.
    setConsoleModel(prev => (allModels.includes(prev) ? prev : (allModels[0] ?? '')))
  }, [shop])

  useEffect(() => {
    if (!shop) return
    const storageMap = shop.consoleStorageMap ?? {}
    const opts = storageMap[consoleModel] ?? []
    setConsoleStorageGb(opts.length > 0 ? opts[0] : null)
  }, [consoleModel, shop])

  const storageOptions: number[] = shop?.consoleStorageMap?.[consoleModel] ?? []

  const platform = platformOfModel(consoleModel, shop)
  const visibleGames = catalog.filter(p => (!p.gameType || p.gameType === consoleType) && isOfferedOn(p, platform))

  useEffect(() => {
    const ok = new Set(visibleGames.map(p => p.id))
    setSelectedGames(prev => (prev.every(id => ok.has(id)) ? prev : prev.filter(id => ok.has(id))))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [consoleModel, consoleType, catalog, shop])

  // Use IDs to distinguish same-named products.
  const toggleGame = (id: string) => {
    setSelectedGames(prev =>
      prev.includes(id) ? prev.filter(g => g !== id) : [...prev, id]
    )
  }

  const allGames = (): string[] => {
    const fromCatalog = selectedGames.map(id => catalog.find(p => p.id === id)?.name).filter(Boolean) as string[]
    const fromText = gamesText.split(',').map(s => s.trim()).filter(Boolean)
    return [...new Set([...fromCatalog, ...fromText])]
  }

  const requiredGb = selectedGames.reduce((sum, id) => {
    const p = catalog.find(x => x.id === id)
    if (!p) return sum
    const size = sizeOn(p, platform)
    if (size !== null) return sum + size
    const m = (p.description || '').match(/(\d+(?:\.\d+)?)GB/)
    return sum + (m ? Number(m[1]) : 0)
  }, 0)

  const storageFreeCalc = consoleStorageGb !== null ? consoleStorageGb - requiredGb : null
  const storageWarning = storageFreeCalc !== null && storageFreeCalc < 0

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) { setErr(t('request.pleaseLogin')); return }
    if (!consoleModel) { setErr(t('request.noConsoleModels', 'The shop has not enabled any console models yet.')); return }
    if (type === 'game_install' && allGames().length === 0) { setErr(t('request.noGamesSelected', 'Pick or type at least one game to install.')); return }
    // Storage size only applies to installs.
    if (type === 'game_install' && storageWarning) { setErr(t('request.notEnoughStorage')); return }
    try {
      await dataProvider.createRequest({
        customerId: user.id,
        customerName: user.name,
        consoleModel,
        consoleStorageGb: consoleStorageGb ?? undefined,
        consoleType,
        type,
        games: type === 'game_install' ? allGames() : undefined,
        storageFree: type === 'game_install' && storageFreeCalc !== null && storageFreeCalc >= 0 ? Math.round(storageFreeCalc) : undefined,
        issueDescription: type === 'repair' ? issue : undefined,
        customerNote: customerNote.trim() || undefined,
      })
      nav('/')
    } catch (e: any) { setErr(e.message) }
  }

  return (
    <div style={{ maxWidth: 600, margin: '0 auto' }} className="card">
      <h2>{t('request.newRequest')}</h2>
      <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 14, marginTop: 16 }}>

        <div>
          <label>{t('request.consoleModel')}</label>
          <select value={consoleModel} onChange={e => setConsoleModel(e.target.value)}>
            {models.map(m => <option key={m} value={m}>{m}</option>)}
          </select>
        </div>

        <div>
          <label>{t('request.consoleStorage')}</label>
          {storageOptions.length > 0 ? (
            <select value={consoleStorageGb ?? ''} onChange={e => setConsoleStorageGb(Number(e.target.value))}>
              {storageOptions.map(gb => (
                <option key={gb} value={gb}>
                  {gb >= 1024 ? `${(gb / 1024).toFixed(0)} TB` : `${gb} GB`}
                </option>
              ))}
            </select>
          ) : (
            <>
              <input
                type="number" min={1} step={1}
                value={consoleStorageGb ?? ''}
                onChange={e => setConsoleStorageGb(e.target.value ? Number(e.target.value) : null)}
                placeholder={t('request.consoleStoragePlaceholder')}
              />
              {!storageOptions.length && (
                <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 3 }}>
                  {t('request.storageNotSet')}
                </div>
              )}
            </>
          )}
        </div>

        <div>
          <label>{t('request.consoleType')}</label>
          <select value={consoleType} onChange={e => setConsoleType(e.target.value as any)}>
            <option value="jailbroken">{t('request.jailbroken')}</option>
            <option value="psn_original">{t('request.original')}</option>
          </select>
        </div>

        <div>
          <label>{t('request.type')}</label>
          <div style={{ display: 'flex', gap: 8 }}>
            {(['game_install', 'repair'] as const).map(r => (
              <button
                key={r}
                type="button"
                onClick={() => setType(r)}
                style={{
                  flex: 1, padding: '10px 0', borderRadius: 10, border: '2px solid',
                  borderColor: type === r ? 'var(--accent-mid)' : 'var(--border)',
                  background: type === r ? 'var(--gradient)' : 'transparent',
                  color: type === r ? '#fff' : 'var(--text)',
                  cursor: 'pointer', fontWeight: 700, fontSize: 14, transition: 'all .15s',
                }}
              >
                {r === 'game_install' ? t('request.gameInstall') : t('request.repair')}
              </button>
            ))}
          </div>
        </div>

        {type === 'game_install' && (
          <>
            {visibleGames.length > 0 && (
              <div>
                <label>{t('shop.pickFromCatalog', 'Pick from shop catalog')}</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 6 }}>
                  {visibleGames.map(p => {
                    const size = sizeOn(p, platform)
                    const sizeLabel = size ? ` · ${size} GB` : ''
                    const selected = selectedGames.includes(p.id)
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => toggleGame(p.id)}
                        style={{
                          padding: '6px 12px', borderRadius: 8, border: '2px solid',
                          borderColor: selected ? 'var(--accent-mid)' : 'var(--border)',
                          background: selected ? 'var(--gradient-soft)' : 'var(--bg-soft)',
                          color: 'var(--text)', cursor: 'pointer', fontSize: 13,
                          fontWeight: selected ? 700 : 400, transition: 'all .13s',
                          display: 'flex', alignItems: 'center', gap: 8, textAlign: 'left',
                        }}
                      >
                        {p.coverUrl && (
                          <img
                            src={p.coverUrl}
                            alt=""
                            style={{ width: 36, height: 36, objectFit: 'cover', borderRadius: 5, flexShrink: 0 }}
                          />
                        )}
                        <span>
                          <span>{p.name}{sizeLabel}</span>
                          {p.description && (
                            <span style={{ display: 'block', fontSize: 11, fontWeight: 400, color: selected ? 'rgba(255,255,255,0.8)' : 'var(--muted)', marginTop: 1 }}>
                              {p.description}
                            </span>
                          )}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            <div>
              <label>{t('request.gamesNotInList')}</label>
              <input
                value={gamesText}
                onChange={e => setGamesText(e.target.value)}
                placeholder="Spider-Man 2, Hogwarts Legacy"
              />
            </div>

            {allGames().length > 0 && consoleStorageGb !== null && (
              <div style={{
                padding: '10px 14px', borderRadius: 10, fontSize: 13,
                background: storageWarning ? '#fef2f2' : '#f0fdf4',
                border: `1px solid ${storageWarning ? '#fca5a5' : '#86efac'}`,
                color: storageWarning ? '#991b1b' : '#166534',
              }}>
                {storageWarning
                  ? t('request.storageWarning', { needed: requiredGb.toFixed(1), total: consoleStorageGb })
                  : t('request.storageOk', { used: requiredGb.toFixed(1), free: storageFreeCalc!.toFixed(1) })
                }
              </div>
            )}

            {allGames().length > 0 && (
              <div style={{ fontSize: 13, color: 'var(--muted)' }}>
                {t('request.gamesToInstall', { games: allGames().join(', ') })}
              </div>
            )}
          </>
        )}

        {type === 'repair' && (
          <div>
            <label>{t('request.issue')}</label>
            <textarea rows={4} value={issue} onChange={e => setIssue(e.target.value)} placeholder={t('request.issuePlaceholder')} />
          </div>
        )}

        <div>
          <label>{t('request.additionalInfo')} <span style={{ fontWeight: 400, color: 'var(--muted)' }}>({t('common.optional', 'optional')})</span></label>
          <textarea
            rows={2}
            value={customerNote}
            onChange={e => setCustomerNote(e.target.value)}
            placeholder={t('request.additionalInfoPlaceholder')}
            style={{ resize: 'vertical' }}
          />
        </div>

        {err && <div style={{ color: '#dc2626', fontSize: 13 }}>{err}</div>}
        <button className="btn-gradient" type="submit">{t('request.submit')}</button>
      </form>
    </div>
  )
}
