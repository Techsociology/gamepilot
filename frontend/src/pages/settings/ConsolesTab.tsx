import { useTranslation } from 'react-i18next'
import { BUILTIN_CONSOLES } from '../../types'
import { ConsoleStorageEditor } from './ConsoleStorageEditor'

export function ConsolesTab({
  allModels, hiddenBuiltins, storageMap,
  newModel, setNewModel, addModel, removeCustomModel, hideBuiltin, restoreBuiltin,
  setModelStorage, saveShop,
  platforms, customPlatforms, modelPlatforms, detectPlatform,
  newPlatform, setNewPlatform, addPlatform, removePlatform, setModelPlatform,
}: {
  allModels: string[]
  hiddenBuiltins: string[]
  storageMap: Record<string, number[]>
  newModel: string
  setNewModel: (v: string) => void
  addModel: () => void
  removeCustomModel: (m: string) => void
  hideBuiltin: (m: string) => void
  restoreBuiltin: (m: string) => void
  setModelStorage: (model: string, opts: number[]) => void
  saveShop: () => void
  platforms: string[]
  customPlatforms: string[]
  modelPlatforms: Record<string, string>
  detectPlatform: (model: string) => string | null
  newPlatform: string
  setNewPlatform: (v: string) => void
  addPlatform: () => void
  removePlatform: (name: string) => void
  setModelPlatform: (model: string, platform: string) => void
}) {
  const { t } = useTranslation()
  return (
    <div className="card">
      <h3>{t('settings.tabConsoles', 'Console Models & Storage')}</h3>
      <p style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 16 }}>
        {t('settings.consolesHint', "Remove models you don't service. For each model, define what storage sizes you see in your shop — customers will pick from these when submitting a request.")}
      </p>

      <div style={{ marginBottom: 18, paddingBottom: 16, borderBottom: '1px solid var(--border)' }}>
        <div style={{ fontSize: 12, color: 'var(--muted)', fontWeight: 600, marginBottom: 6, textTransform: 'uppercase', letterSpacing: '.04em' }}>{t('settings.platforms', 'Platforms')}</div>
        <p style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 10 }}>
          {t('settings.platformsHint', 'A platform groups console models (PS5, Xbox Series…). Games can be limited to some platforms and can have a different size on each.')}
        </p>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
          {platforms.map(p => (
            <span key={p} className="badge" style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}>
              {p}
              {customPlatforms.includes(p) && (
                <button type="button" aria-label={t('common.remove', 'Remove')} onClick={() => removePlatform(p)}
                  style={{ background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer', padding: 0, fontSize: 12 }}>×</button>
              )}
            </span>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <input value={newPlatform} onChange={e => setNewPlatform(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addPlatform() } }}
            placeholder={t('settings.platformPlaceholder', 'e.g. Xbox Series')} />
          <button className="btn-gradient" type="button" onClick={addPlatform}>{t('settings.addModel', 'Add')}</button>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {allModels.map(m => {
          const isCustom = !BUILTIN_CONSOLES.includes(m)
          return (
            <div key={m} style={{
              padding: '12px 14px', borderRadius: 10,
              border: '1.5px solid var(--border)', background: 'var(--bg-soft)',
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <span style={{ fontWeight: 700, fontSize: 14 }}>{m}</span>
                <button
                  type="button"
                  onClick={() => isCustom ? removeCustomModel(m) : hideBuiltin(m)}
                  style={{ background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer', fontSize: 12, fontWeight: 600 }}
                >
                  {isCustom ? `× ${t('common.remove', 'Remove')}` : `× ${t('settings.hide', 'Hide')}`}
                </button>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 12, color: 'var(--muted)' }}>{t('settings.platform', 'Platform')}:</span>
                <select value={modelPlatforms[m] ?? ''} onChange={e => setModelPlatform(m, e.target.value)} style={{ width: 'auto' }}>
                  <option value="">
                    {detectPlatform(m)
                      ? t('settings.platformAuto', 'Automatic ({{platform}})', { platform: detectPlatform(m) })
                      : t('settings.platformNotSet', 'Not set')}
                  </option>
                  {platforms.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
                {!modelPlatforms[m] && !detectPlatform(m) && (
                  <span style={{ fontSize: 11, color: '#b45309' }}>{t('settings.platformNotSetHint', 'Customers on this model only see games that are not limited to a platform.')}</span>
                )}
              </div>
              <div style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 6 }}>{t('settings.storageOptions', 'Storage options')}:</div>
              <ConsoleStorageEditor
                options={storageMap[m] ?? []}
                onChange={opts => setModelStorage(m, opts)}
              />
            </div>
          )
        })}
      </div>

      {hiddenBuiltins.length > 0 && (
        <div style={{ marginTop: 14 }}>
          <div style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 6 }}>{t('settings.hiddenModels', 'Hidden models (click to restore)')}:</div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {hiddenBuiltins.map(m => (
              <button key={m} type="button" onClick={() => restoreBuiltin(m)}
                style={{ padding: '3px 10px', borderRadius: 20, fontSize: 12, border: '1px dashed var(--border)', background: 'transparent', color: 'var(--muted)', cursor: 'pointer' }}>
                + {m}
              </button>
            ))}
          </div>
        </div>
      )}

      <div style={{ marginTop: 16, paddingTop: 14, borderTop: '1px solid var(--border)' }}>
        <div style={{ fontSize: 12, color: 'var(--muted)', fontWeight: 600, marginBottom: 8, textTransform: 'uppercase', letterSpacing: '.04em' }}>{t('settings.addCustomModel', 'Add Custom Model')}</div>
        <div style={{ display: 'flex', gap: 8 }}>
          <input value={newModel} onChange={e => setNewModel(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addModel() } }}
            placeholder={t('settings.modelPlaceholder', 'e.g. PS5 Fat (CFI-1000A)')} />
          <button className="btn-gradient" type="button" onClick={addModel}>{t('settings.addModel', 'Add')}</button>
        </div>
      </div>

      <button className="btn-gradient" type="button" style={{ marginTop: 16 }} onClick={saveShop}>
        {t('settings.saveModels', 'Save Models & Storage')}
      </button>
    </div>
  )
}
