import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { dataProvider } from '../data'
import type { Shop, ReceiptBlock } from '../types'
import type { ShopUser } from '../data/DataProvider'
import { BUILTIN_CONSOLES, DEFAULT_RECEIPT_BLOCKS } from '../types'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../context/AuthContext'
import { imageToDataUrl } from '../utils/image'
import { useShop } from '../context/ShopContext'
import { validateBackup } from '../utils/backup'
import { customersToCsv, downloadCsv, requestsToCsv } from '../utils/csv'
import { GeneralTab } from './settings/GeneralTab'
import { allPlatforms, platformOfModel } from '../utils/platforms'
import { ConsolesTab } from './settings/ConsolesTab'
import { ReceiptTab } from './settings/ReceiptTab'
import { UsersTab } from './settings/UsersTab'

export default function ShopSettings() {
  const { t } = useTranslation()
  const { user, updateSession } = useAuth()
  const { shop: ctxShop, refreshShop } = useShop()
  const { tab: tabParam } = useParams<{ tab: string }>()
  const nav = useNavigate()
  const [shop, setShop] = useState<Shop | null>(null)
  const [versions, setVersions] = useState<{ frontend: string; backend: string } | null>(null)
  const [newModel, setNewModel] = useState('')
  const [newPlatform, setNewPlatform] = useState('')
  const [email, setEmail] = useState(user?.email || '')
  const [phone, setPhone] = useState(user?.phone || '')
  const [currentPwd, setCurrentPwd] = useState('')
  const [newPwd, setNewPwd] = useState('')
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')
  const [shopUsers, setShopUsers] = useState<ShopUser[] | null>(null)
  const [usersErr, setUsersErr] = useState('')
  const [tempPwdFor, setTempPwdFor] = useState<{ userId: string; password: string } | null>(null)
  const validTabs = ['general', 'consoles', 'receipt', 'users'] as const
  type TabKey = typeof validTabs[number]
  const tab: TabKey = validTabs.includes(tabParam as TabKey) ? (tabParam as TabKey) : 'general'
  useEffect(() => {
    if (tabParam && !validTabs.includes(tabParam as TabKey)) nav('/shop/settings/general', { replace: true })
  }, [tabParam])

  useEffect(() => { if (ctxShop) setShop(ctxShop) }, [ctxShop])

  useEffect(() => {
    dataProvider.getVersions().then(setVersions).catch(() => {})
    dataProvider.getShopUsers().then(setShopUsers).catch(e => setUsersErr(e.message))
  }, [])

  const handleResetPassword = async (userId: string) => {
    if (!confirm(t('settings.confirmResetPassword', "Reset this user's password? Their current password stops working immediately."))) return
    try {
      const { tempPassword } = await dataProvider.resetShopUserPassword(userId)
      setTempPwdFor({ userId, password: tempPassword })
    } catch (e) {
      setUsersErr(e instanceof Error ? e.message : t('settings.resetFailed', 'Reset failed.'))
    }
  }

  const handleDeleteUser = async (userId: string) => {
    if (!confirm(t('settings.confirmDeleteUser', 'Delete this user account? This cannot be undone.'))) return
    try {
      await dataProvider.deleteShopUser(userId)
      setShopUsers(prev => prev?.filter(u => u.id !== userId) ?? prev)
    } catch (e) {
      setUsersErr(e instanceof Error ? e.message : t('settings.deleteFailed', 'Delete failed.'))
    }
  }

  const getBlocks = (): ReceiptBlock[] => {
    const cfg = shop?.receiptConfig
    if (cfg?.blocks && cfg.blocks.length > 0) return cfg.blocks
    return DEFAULT_RECEIPT_BLOCKS
  }

  const setBlocks = (blocks: ReceiptBlock[]) => {
    if (!shop) return
    setShop({ ...shop, receiptConfig: { ...(shop.receiptConfig ?? {}), blocks } })
  }

  const saveShop = async (e?: React.FormEvent) => {
    e?.preventDefault()
    if (!shop) return
    try {
      // Null clears; undefined is omitted.
      await dataProvider.updateShop({ ...shop, logo: shop.logo ?? null, receiptLogo: shop.receiptLogo ?? null })
      await refreshShop()
      setMsg(t('settings.savedOk', 'Settings saved.'))
      setTimeout(() => setMsg(''), 3000)
    } catch (e: any) { setErr(e.message) }
  }

  const handleLogo = async (e: React.ChangeEvent<HTMLInputElement>, field: 'logo' | 'receiptLogo') => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const dataUrl = await imageToDataUrl(file, 512)
      setShop(s => (s ? { ...s, [field]: dataUrl } : s))
    } catch (er: any) { setErr(er.message) }
  }

  const addModel = () => {
    if (!newModel.trim() || !shop) return
    const hidden = shop.hiddenBuiltinConsoles ?? []
    const custom = shop.customConsoleModels ?? []
    const all = [...BUILTIN_CONSOLES.filter(m => !hidden.includes(m)), ...custom].map(m => m.toLowerCase())
    if (all.includes(newModel.trim().toLowerCase())) { setErr(t('settings.modelExists', 'That model already exists.')); return }
    setShop({ ...shop, customConsoleModels: [...custom, newModel.trim()] })
    setNewModel('')
  }

  const removeCustomModel = (m: string) => {
    if (!shop) return
    const { [m]: _gone, ...modelPlatforms } = shop.modelPlatforms ?? {}
    setShop({ ...shop, customConsoleModels: (shop.customConsoleModels ?? []).filter(x => x !== m), modelPlatforms })
  }

  const addPlatform = () => {
    const name = newPlatform.trim()
    if (!name || !shop) return
    if (allPlatforms(shop).some(p => p.toLowerCase() === name.toLowerCase())) { setErr(t('settings.platformExists', 'That platform already exists.')); return }
    setShop({ ...shop, customPlatforms: [...(shop.customPlatforms ?? []), name] })
    setNewPlatform('')
  }

  const removePlatform = (name: string) => {
    if (!shop) return
    const modelPlatforms = Object.fromEntries(Object.entries(shop.modelPlatforms ?? {}).filter(([, p]) => p !== name))
    setShop({ ...shop, customPlatforms: (shop.customPlatforms ?? []).filter(p => p !== name), modelPlatforms })
  }

  // Empty means detect platform from model name.
  const setModelPlatform = (model: string, platform: string) => {
    if (!shop) return
    const { [model]: _old, ...rest } = shop.modelPlatforms ?? {}
    setShop({ ...shop, modelPlatforms: platform ? { ...rest, [model]: platform } : rest })
  }

  const hideBuiltin = (m: string) => {
    if (!shop) return
    setShop({ ...shop, hiddenBuiltinConsoles: [...(shop.hiddenBuiltinConsoles ?? []), m] })
  }

  const restoreBuiltin = (m: string) => {
    if (!shop) return
    setShop({ ...shop, hiddenBuiltinConsoles: (shop.hiddenBuiltinConsoles ?? []).filter(x => x !== m) })
  }

  const setModelStorage = (model: string, opts: number[]) => {
    if (!shop) return
    const map = { ...(shop.consoleStorageMap ?? {}), [model]: opts }
    setShop({ ...shop, consoleStorageMap: map })
  }

  const exportBackup = async () => {
    try {
      const data = await dataProvider.exportBackup()
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download = 'gamepilot-backup-' + Date.now() + '.json'
      a.click()
    } catch (e: any) { alert(t('settings.exportFailed', 'Export failed: {{error}}', { error: e.message })) }
  }

  const exportCsv = async (kind: 'requests' | 'customers') => {
    try {
      const csv = kind === 'requests' ? requestsToCsv(await dataProvider.getRequests()) : customersToCsv(await dataProvider.getShopUsers())
      downloadCsv(`gamepilot-${kind}-${new Date().toISOString().slice(0, 10)}.csv`, csv)
    } catch (e: any) { alert(t('settings.exportFailed', 'Export failed: {{error}}', { error: e.message })) }
  }

  // Validate files before confirmation.
  const restoreBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target
    const file = input.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = async () => {
      input.value = ''   // Allow reselecting rejected files.
      let data: unknown
      try { data = JSON.parse(reader.result as string) }
      catch { alert(t('settings.restoreNotJson', 'Restore cancelled: this file is not valid JSON.')); return }
      const check = validateBackup(data)
      if (!check.ok) { alert(t('settings.restoreInvalid', 'Restore cancelled: {{error}}', { error: check.error })); return }
      const s = check.summary
      if (!confirm(t('settings.restoreConfirm',
        'Restore {{requests}} requests, {{products}} products and {{history}} status-history entries? This overwrites current shop data.',
        { requests: s.requests, products: s.products, history: s.history }))) return
      try {
        await dataProvider.importBackup(data as Record<string, unknown>)
        alert(t('settings.restoreDone', 'Restored!')); window.location.reload()
      } catch (err: any) { alert(t('settings.restoreFailed', 'Restore failed: {{error}}', { error: err.message })) }
    }
    reader.readAsText(file)
  }

  const updateAccount = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(''); setMsg('')
    try {
      const r = await dataProvider.updateAccount(currentPwd, newPwd || undefined, email.trim(), phone.trim())
      // Keep the device signed in with the new token.
      if (r) updateSession(r.user ?? {}, r.token)
      setMsg(t('settings.accountUpdated', 'Account updated!')); setCurrentPwd(''); setNewPwd('')
      setTimeout(() => setMsg(''), 3000)
    } catch (e: any) { setErr(e.message) }
  }

  if (!shop) return <div className="card">{t('settings.loadingSettings', 'Loading settings...')}</div>

  const hiddenBuiltins = shop.hiddenBuiltinConsoles ?? []
  const visibleBuiltins = BUILTIN_CONSOLES.filter(m => !hiddenBuiltins.includes(m))
  const allModels = [...visibleBuiltins, ...(shop.customConsoleModels ?? [])]
  const storageMap = shop.consoleStorageMap ?? {}

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 760, margin: '0 auto' }}>
      {msg && <div style={{ color: '#166534', background: '#dcfce7', padding: 12, borderRadius: 10, fontSize: 13 }}>{msg}</div>}
      {err && <div style={{ color: '#991b1b', background: '#fee2e2', padding: 12, borderRadius: 10, fontSize: 13, cursor: 'pointer' }} onClick={() => setErr('')}>{err} ×</div>}

      {tab === 'general' && (
        <GeneralTab
          shop={shop} setShop={setShop} saveShop={saveShop}
          handleLogo={handleLogo} exportBackup={exportBackup} exportCsv={exportCsv} restoreBackup={restoreBackup}
          versions={versions}
          email={email} setEmail={setEmail} phone={phone} setPhone={setPhone}
          currentPwd={currentPwd} setCurrentPwd={setCurrentPwd} newPwd={newPwd} setNewPwd={setNewPwd}
          updateAccount={updateAccount}
        />
      )}

      {tab === 'consoles' && (
        <ConsolesTab
          allModels={allModels} hiddenBuiltins={hiddenBuiltins} storageMap={storageMap}
          newModel={newModel} setNewModel={setNewModel} addModel={addModel}
          removeCustomModel={removeCustomModel} hideBuiltin={hideBuiltin} restoreBuiltin={restoreBuiltin}
          setModelStorage={setModelStorage} saveShop={() => saveShop()}
          platforms={allPlatforms(shop)} customPlatforms={shop.customPlatforms ?? []}
          modelPlatforms={shop.modelPlatforms ?? {}} detectPlatform={m => platformOfModel(m, { customPlatforms: shop.customPlatforms, modelPlatforms: {} })}
          newPlatform={newPlatform} setNewPlatform={setNewPlatform}
          addPlatform={addPlatform} removePlatform={removePlatform} setModelPlatform={setModelPlatform}
        />
      )}

      {tab === 'receipt' && (
        <ReceiptTab
          shop={shop} setShop={setShop} saveShop={saveShop} handleLogo={handleLogo}
          getBlocks={getBlocks} setBlocks={setBlocks}
        />
      )}

      {tab === 'users' && (
        <UsersTab
          shopUsers={shopUsers} usersErr={usersErr} tempPwdFor={tempPwdFor} setTempPwdFor={setTempPwdFor}
          handleResetPassword={handleResetPassword} handleDeleteUser={handleDeleteUser}
        />
      )}
    </div>
  )
}
