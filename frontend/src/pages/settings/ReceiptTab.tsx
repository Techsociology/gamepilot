import { useTranslation } from 'react-i18next'
import type { Shop, ReceiptBlock } from '../../types'
import { ReceiptBlockEditor } from './ReceiptBlockEditor'
import { languages } from '../../i18n/config'

export function ReceiptTab({
  shop, setShop, saveShop, handleLogo, getBlocks, setBlocks,
}: {
  shop: Shop
  setShop: (s: Shop) => void
  saveShop: (e?: React.FormEvent) => void
  handleLogo: (e: React.ChangeEvent<HTMLInputElement>, field: 'logo' | 'receiptLogo') => void
  getBlocks: () => ReceiptBlock[]
  setBlocks: (b: ReceiptBlock[]) => void
}) {
  const { t } = useTranslation()
  return (
    <>
      <form onSubmit={saveShop} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <h3>{t('settings.branding', 'Shop Profile')}</h3>
        <div>
          <label>{t('settings.shopName', 'Shop Name')}</label>
          <input value={shop.name} onChange={e => setShop({ ...shop, name: e.target.value })} />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div>
            <label>{t('settings.address', 'Address')}</label>
            <input value={shop.address} onChange={e => setShop({ ...shop, address: e.target.value })} />
          </div>
          <div>
            <label>{t('settings.phone', 'Phone')}</label>
            <input value={shop.phone} onChange={e => setShop({ ...shop, phone: e.target.value })} placeholder="+98 912 000 0000" />
            <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 4 }}>
              {t('settings.phoneReceiptHint', 'Printed on customer receipts. Not used for login.')}
            </div>
          </div>
        </div>
        <div>
          <label>{t('settings.shopEmail', 'Shop Email')} <span style={{ fontWeight: 400, color: 'var(--muted)' }}>({t('settings.shownOnReceipts', 'shown on receipts')})</span></label>
          <input type="email" value={shop.email || ''} onChange={e => setShop({ ...shop, email: e.target.value })} placeholder="contact@yourshop.com" />
        </div>
        <button className="btn-gradient" type="submit">{t('common.save', 'Save')}</button>
      </form>

      <form onSubmit={saveShop} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <h3>{t('settings.tabReceipt', 'Receipt Customization')}</h3>
        <p style={{ fontSize: 13, color: 'var(--muted)', marginTop: -8 }}>
          {t('settings.receiptHint', 'Drag blocks to reorder them on the printed receipt. The preview updates live.')}
        </p>

        <div>
          <label style={{ fontWeight: 600 }}>{t('settings.receiptLanguage', 'Receipt language')}</label>
          <select
            value={shop.receiptConfig?.language ?? ''}
            onChange={e => setShop({ ...shop, receiptConfig: { ...(shop.receiptConfig ?? {}), language: e.target.value || undefined } })}
          >
            <option value="">{t('settings.receiptLanguageAuto', 'Follow app language')}</option>
            {languages.map(l => <option key={l.code} value={l.code}>{l.label}</option>)}
          </select>
          <p style={{ fontSize: 12, color: 'var(--muted)', margin: '4px 0 0' }}>
            {t('settings.receiptLanguageHint', 'Language and text direction used on printed receipts. Text you type yourself (shop name, tagline, notes) is printed exactly as entered.')}
          </p>
        </div>

        <div>
          <label style={{ fontWeight: 600 }}>{t('settings.receiptLogo', 'Receipt Logo')}</label>
          <p style={{ fontSize: 12, color: 'var(--muted)', margin: '2px 0 6px' }}>{t('settings.receiptLogoHint', 'Upload a black-on-white version. Falls back to shop logo.')}</p>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            {shop.receiptLogo && (
              <div style={{ position: 'relative' }}>
                <img src={shop.receiptLogo} alt={t('settings.receiptLogoAlt', 'Receipt logo')} style={{ width: 56, height: 56, objectFit: 'contain', borderRadius: 10, border: '1.5px solid var(--border)' }} />
                <button type="button" onClick={() => setShop({ ...shop, receiptLogo: undefined })}
                  style={{ position: 'absolute', top: -6, right: -6, background: '#dc2626', color: '#fff', border: 'none', borderRadius: '50%', width: 20, height: 20, cursor: 'pointer', fontSize: 11 }}>×</button>
              </div>
            )}
            <input type="file" accept="image/*" onChange={e => handleLogo(e, 'receiptLogo')} style={{ width: 'auto' }} />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div>
            <label>{t('settings.receiptTagline', 'Tagline')}</label>
            <input value={shop.receiptTagline || ''} onChange={e => setShop({ ...shop, receiptTagline: e.target.value })} placeholder={t('settings.taglinePlaceholder', 'Thank you for choosing us!')} />
          </div>
          <div>
            <label>{t('settings.footerText', 'Footer Text')}</label>
            <input value={shop.receiptFooter || ''} onChange={e => setShop({ ...shop, receiptFooter: e.target.value })} placeholder={`— ${shop.name} —`} />
          </div>
        </div>

        <div>
          <label>{t('settings.customNotes', 'Custom Notes')} <span style={{ fontWeight: 400, color: 'var(--muted)' }}>— {t('settings.customNotesHint', 'printed on every receipt')}</span></label>
          <textarea rows={2}
            value={shop.receiptConfig?.customNotes || ''}
            onChange={e => setShop({ ...shop, receiptConfig: { ...(shop.receiptConfig ?? {}), customNotes: e.target.value } })}
            placeholder={t('settings.customNotesPlaceholder', 'e.g. Warranty: 30 days on all repairs.')}
          />
        </div>

        <div>
          <label style={{ fontWeight: 600, display: 'block', marginBottom: 10 }}>{t('settings.blockOrder', 'Block order & visibility')}</label>
          <ReceiptBlockEditor
            blocks={getBlocks()}
            receiptLang={shop.receiptConfig?.language}
            onChange={setBlocks}
            logoPosition={shop.receiptConfig?.logoPosition ?? 'center'}
            onLogoPosition={p => setShop({ ...shop, receiptConfig: { ...(shop.receiptConfig ?? {}), logoPosition: p } })}
          />
        </div>

        <button className="btn-gradient" type="submit">{t('settings.saveReceipt', 'Save Receipt Settings')}</button>
      </form>
    </>
  )
}
