import { useEffect, useState } from 'react'
import { dataProvider } from '../data'
import type { Product } from '../types'
import { useTranslation } from 'react-i18next'
import { imageToDataUrl } from '../utils/image'
import { useShop } from '../context/ShopContext'
import { allPlatforms } from '../utils/platforms'
import { PlatformPicker, platformFields, platformState } from '../components/PlatformPicker'

function seedSize(prevSel: string[], nextSel: string[], sizes: Record<string, string>, general: string) {
  const first = nextSel.find(p => !prevSel.includes(p))
  if (prevSel.length === 0 && first && general && !sizes[first]) return { ...sizes, [first]: general }
  return sizes
}

export default function GamesCatalog() {
  const { t } = useTranslation()
  const { shop } = useShop()
  const platforms = allPlatforms(shop)
  const [products, setProducts] = useState<Product[]>([])
  const [name, setName]     = useState('')
  const [desc, setDesc]     = useState('')
  const [sizeGb, setSizeGb] = useState('')
  const [coverUrl, setCoverUrl] = useState('')
  const [gameType, setGameType] = useState<'jailbroken' | 'psn_original'>('jailbroken')
  const [platSel, setPlatSel] = useState<string[]>([])
  const [platSizes, setPlatSizes] = useState<Record<string, string>>({})
  const [editPlatSel, setEditPlatSel] = useState<string[]>([])
  const [editPlatSizes, setEditPlatSizes] = useState<Record<string, string>>({})
  const [err, setErr] = useState('')
  const [editId, setEditId] = useState<string | null>(null)
  const [editName, setEditName]     = useState('')
  const [editDesc, setEditDesc]     = useState('')
  const [editSize, setEditSize]     = useState('')
  const [editCover, setEditCover]   = useState('')
  const [editGameType, setEditGameType] = useState<'jailbroken' | 'psn_original'>('jailbroken')

  const load = () => dataProvider.getProducts().then(setProducts).catch(e => setErr(e?.message || ''))
  useEffect(() => { load() }, [])

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>, isEdit: boolean) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const dataUrl = await imageToDataUrl(file, 400)   // Use thumbnails to save database space.
      if (isEdit) setEditCover(dataUrl)
      else setCoverUrl(dataUrl)
    } catch (er: any) { setErr(er.message) }
  }

  const add = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name) return
    setErr('')
    try {
      await dataProvider.createProduct({
        name,
        description: desc,
        sizeGb: platSel.length === 0 && sizeGb ? Number(sizeGb) : undefined,
        coverUrl: coverUrl || undefined,
        gameType,
        ...platformFields(platSel, platSizes),
      })
      setPlatSel([]); setPlatSizes({})
      setName(''); setDesc(''); setSizeGb(''); setCoverUrl('')
      setGameType('jailbroken'); load()
    } catch (er: any) { setErr(er.message) }
  }

  const startEdit = (p: Product) => {
    setEditId(p.id)
    setEditName(p.name)
    setEditDesc(p.description || '')
    setEditSize(p.sizeGb !== undefined && p.sizeGb !== null ? String(p.sizeGb) : '')
    setEditCover(p.coverUrl || '')
    setEditGameType(p.gameType || 'jailbroken')
    const ps = platformState(p)
    setEditPlatSel(ps.selected); setEditPlatSizes(ps.sizes)
  }

  const saveEdit = async (id: string) => {
    setErr('')
    try {
      // Null clears; undefined is omitted.
      await dataProvider.updateProduct(id, {
        name: editName,
        description: editDesc,
        sizeGb: editPlatSel.length === 0 && editSize ? Number(editSize) : null,
        coverUrl: editCover || null,
        gameType: editGameType,
        ...platformFields(editPlatSel, editPlatSizes),
      })
      setEditId(null); load()
    } catch (er: any) { setErr(er.message) }
  }

  const remove = async (id: string) => {
    if (!confirm(t('common.confirmDelete', 'Delete this game?'))) return
    try { await dataProvider.deleteProduct(id); load() } catch (er: any) { setErr(er.message) }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 960, margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2>{t('shop.games', 'Games Catalog')}</h2>
        <span style={{ fontSize: 13, color: 'var(--muted)' }}>{products.length} {t('shop.gamesCount', 'titles')}</span>
      </div>

      {err && <div style={{ color: '#991b1b', background: '#fee2e2', padding: 10, borderRadius: 10, fontSize: 13, cursor: 'pointer' }} onClick={() => setErr('')}>{err} ×</div>}

      <form onSubmit={add} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <h3 style={{ marginBottom: 4 }}>{t('shop.addGame', 'Add Game')}</h3>
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: 10 }}>
          <div>
            <label>{t('shop.gameTitle', 'Title')}</label>
            <input value={name} onChange={e => setName(e.target.value)} placeholder="Elden Ring" required />
          </div>
          <div>
            <label>{t('shop.gameSize', 'Size (GB)')}</label>
            {platSel.length > 0 ? (
              <div style={{ fontSize: 12, color: 'var(--muted)', padding: '8px 0' }}>{t('shop.sizePerPlatform', 'Set per platform below')}</div>
            ) : (
            <input type="number" value={sizeGb} onChange={e => setSizeGb(e.target.value)} placeholder="50" step="0.1" min="0" />
            )}
          </div>
          <div>
            <label>{t('common.type', 'Type')}</label>
            <select value={gameType} onChange={e => setGameType(e.target.value as any)}>
              <option value="jailbroken">{t('shop.typeJailbrokenHen', 'Jailbroken / Hen')}</option>
              <option value="psn_original">{t('shop.typeOriginal', 'Original')}</option>
            </select>
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <div>
            <label>{t('common.description', 'Description')}</label>
            <input value={desc} onChange={e => setDesc(e.target.value)} placeholder={t('shop.descPlaceholder', 'Genre, release year...')} />
          </div>
          <div>
            <label>{t('shop.gamePicture', 'Cover Image')}</label>
            {coverUrl ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <img src={coverUrl} alt="" style={{ width: 40, height: 40, objectFit: 'cover', borderRadius: 6 }} />
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <input type="file" accept="image/*" onChange={e => handleImageUpload(e, false)} style={{ fontSize: 12 }} />
                  <button type="button" onClick={() => setCoverUrl('')}
                    style={{ fontSize: 11, background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer', textAlign: 'left', padding: 0 }}>
                    {t('common.remove', 'Remove')}
                  </button>
                </div>
              </div>
            ) : (
              <input type="file" accept="image/*" onChange={e => handleImageUpload(e, false)} />
            )}
          </div>
        </div>
        <div>
          <label>{t('shop.platforms', 'Platforms')}</label>
          <PlatformPicker platforms={platforms} selected={platSel} sizes={platSizes}
            onChange={(s, z) => { setPlatSizes(seedSize(platSel, s, z, sizeGb)); setPlatSel(s) }} />
        </div>
        <button className="btn-gradient" type="submit" style={{ alignSelf: 'flex-start' }}>
          {t('shop.addGame', 'Add Game')}
        </button>
      </form>

      <div className="card" style={{ padding: 0, overflow: 'auto' }}>
        <table>
          <thead>
            <tr>
              <th style={{ width: 52 }}>{t('shop.cover', 'Cover')}</th>
              <th>{t('shop.gameTitle', 'Title')}</th>
              <th>{t('shop.gameSize', 'Size')}</th>
              <th>{t('common.type', 'Type')}</th>
              <th>{t('shop.platforms', 'Platforms')}</th>
              <th>{t('common.description', 'Description')}</th>
              <th style={{ width: 120 }}></th>
            </tr>
          </thead>
          <tbody>
            {products.length === 0 && (
              <tr><td colSpan={7} style={{ color: 'var(--muted)', textAlign: 'center', padding: 24 }}>
                {t('shop.noGames', 'No games in catalog yet.')}
              </td></tr>
            )}
            {products.map(p => (
              <tr key={p.id}>
                {editId === p.id ? (
                  <>
                    <td>
                      {editCover
                        ? <div style={{ display: 'flex', flexDirection: 'column', gap: 4, alignItems: 'center' }}>
                            <img src={editCover} alt="" style={{ width: 36, height: 36, objectFit: 'cover', borderRadius: 6 }} />
                            <button type="button" onClick={() => setEditCover('')}
                              style={{ fontSize: 10, background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer', padding: 0 }}>×</button>
                          </div>
                        : <input type="file" accept="image/*" onChange={e => handleImageUpload(e, true)} style={{ width: 90 }} />
                      }
                    </td>
                    <td><input value={editName} onChange={e => setEditName(e.target.value)} /></td>
                    <td>{editPlatSel.length > 0
                      ? <span style={{ color: 'var(--muted)', fontSize: 11 }}>—</span>
                      : <input type="number" value={editSize} onChange={e => setEditSize(e.target.value)} placeholder={t('placeholders.gb', 'GB')} step="0.1" style={{ width: 70 }} />}</td>
                    <td>
                      <select value={editGameType} onChange={e => setEditGameType(e.target.value as any)}>
                        <option value="jailbroken">{t('shop.typeJailbroken', 'Jailbroken')}</option>
                        <option value="psn_original">{t('shop.typeOriginal', 'Original')}</option>
                      </select>
                    </td>
                    <td style={{ minWidth: 220 }}>
                      <PlatformPicker compact platforms={platforms} selected={editPlatSel} sizes={editPlatSizes}
                        onChange={(s, z) => { setEditPlatSizes(seedSize(editPlatSel, s, z, editSize)); setEditPlatSel(s) }} />
                    </td>
                    <td><input value={editDesc} onChange={e => setEditDesc(e.target.value)} /></td>
                    <td style={{ display: 'flex', gap: 6 }}>
                      <button className="btn-gradient" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => saveEdit(p.id)}>{t('common.save', 'Save')}</button>
                      <button className="btn-ghost" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => setEditId(null)}>{t('common.cancel', 'Cancel')}</button>
                    </td>
                  </>
                ) : (
                  <>
                    <td>
                      {p.coverUrl
                        ? <img src={p.coverUrl} alt="" style={{ width: 36, height: 36, objectFit: 'cover', borderRadius: 6 }} />
                        : <span style={{ color: 'var(--muted)', fontSize: 11 }}>—</span>
                      }
                    </td>
                    <td><b>{p.name}</b></td>
                    <td style={{ color: 'var(--accent-mid)' }}>
                      {(p.platforms ?? []).length === 0 && p.sizeGb !== undefined && p.sizeGb !== null ? `${p.sizeGb} GB` : '—'}
                    </td>
                    <td>
                      <span className="badge" style={{
                        background: p.gameType === 'jailbroken' ? '#fee2e2' : '#dbeafe',
                        color: p.gameType === 'jailbroken' ? '#991b1b' : '#1e40af',
                      }}>
                        {p.gameType === 'jailbroken' ? t('shop.typeJailbroken', 'Jailbroken') : t('shop.typeOriginal', 'Original')}
                      </span>
                    </td>
                    <td style={{ fontSize: 13 }}>
                      {(p.platforms ?? []).length === 0
                        ? <span style={{ color: 'var(--muted)' }}>{t('shop.allPlatforms', 'All')}</span>
                        : (p.platforms ?? []).map(pl => {
                            const sz = p.sizeByPlatform?.[pl]
                            return <span key={pl} className="badge" style={{ marginInlineEnd: 4 }}>{pl}{sz !== undefined ? ` · ${sz} GB` : ''}</span>
                          })}
                    </td>
                    <td style={{ color: 'var(--muted)', fontSize: 13 }}>{p.description || '—'}</td>
                    <td style={{ display: 'flex', gap: 6 }}>
                      <button className="btn-ghost" style={{ padding: '4px 8px', fontSize: 12 }} onClick={() => startEdit(p)}>{t('common.edit', 'Edit')}</button>
                      <button className="btn-ghost" style={{ padding: '4px 8px', fontSize: 12, color: '#dc2626' }} onClick={() => remove(p.id)}>{t('common.delete', 'Delete')}</button>
                    </td>
                  </>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
