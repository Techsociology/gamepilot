import { useTranslation } from 'react-i18next'
import type { TFunction } from 'i18next'
import type { Request, Shop, ReceiptBlock, ReceiptBlockType, ReceiptConfig } from '../types'
import { DEFAULT_RECEIPT_BLOCKS } from '../types'
import { languages } from '../i18n/config'
import { activeLang, dateLocaleFor } from '../utils/lang'
import { shortId } from '../utils/shortId'

function gbLabel(gb: number) {
  return gb >= 1024 ? `${(gb / 1024).toFixed(0)} TB` : `${gb} GB`
}

function getBlocks(cfg: ReceiptConfig): ReceiptBlock[] {
  return cfg.blocks && cfg.blocks.length > 0 ? cfg.blocks : DEFAULT_RECEIPT_BLOCKS
}

function renderBlock(
  type: ReceiptBlockType,
  req: Request,
  shop: Shop,
  cfg: ReceiptConfig,
  t: TFunction,
  dateLocale: string
): React.ReactNode {
  const logo    = shop.receiptLogo || shop.logo
  const tagline = shop.receiptTagline
  const footer  = shop.receiptFooter || `— ${shop.name} —`
  const logoPos = cfg.logoPosition ?? 'center'
  const logoAlign = logoPos === 'left' ? 'flex-start' : logoPos === 'right' ? 'flex-end' : 'center'

  switch (type) {
    case 'logo':
      return logo ? (
        <div style={{ display: 'flex', justifyContent: logoAlign, marginBottom: 6 }}>
          <img src={logo} alt={t('settings.logoAlt', 'Logo')} style={{ maxWidth: '40mm', maxHeight: '20mm', objectFit: 'contain' }} />
        </div>
      ) : null

    case 'header':
      return (
        <div style={{ marginBottom: 4 }}>
          <div dir="auto" style={{ fontWeight: 800, fontSize: 15, textAlign: 'center' }}>{shop.name}</div>
          {shop.address && <div dir="auto" style={{ fontSize: 10, textAlign: 'center' }}>{shop.address}</div>}
          {shop.phone   && <div dir="ltr" style={{ fontSize: 10, textAlign: 'center' }}>{shop.phone}</div>}
          {shop.email   && <div dir="ltr" style={{ fontSize: 10, textAlign: 'center' }}>{shop.email}</div>}
        </div>
      )

    case 'divider':
      return <div style={{ borderBottom: '1px dashed #000', margin: '6px 0' }} />

    case 'date':
      return <div>{t('common.date', 'Date')}: {new Date(req.createdAt).toLocaleString(dateLocale)}</div>

    case 'customer':
      return <div>{t('settings.customer', 'Customer')}: <bdi>{req.customerName}</bdi></div>

    case 'console':
      return (
        <div>
          {t('receipt.console', 'Console')}: {req.consoleModel}
          {req.consoleStorageGb ? ` (${gbLabel(req.consoleStorageGb)})` : ''}
          {req.consoleType ? ` [${req.consoleType === 'jailbroken' ? t('receipt.jailbroken', 'Jailbroken') : t('receipt.original', 'PSN Original')}]` : ''}
          <br />
          {t('receipt.type', 'Type')}: {req.type === 'game_install' ? t('request.gameInstall', 'Game Install') : t('request.repair', 'Repair')}
        </div>
      )

    case 'games':
      return req.games && req.games.length > 0 ? (
        <div style={{ borderTop: '1px dashed #888', paddingTop: 6, marginTop: 4 }}>
          <div style={{ fontWeight: 700 }}>{t('receipt.gamesToInstall', 'Games to install')}:</div>
          {req.games.map((g, i) => <div key={i}>· <bdi>{g}</bdi></div>)}
          {req.storageFree != null && (
            <div style={{ fontSize: 10, color: '#555', marginTop: 4 }}>{t('receipt.freeAfterInstall', 'Free after install')}: {req.storageFree} GB</div>
          )}
        </div>
      ) : null

    case 'issue':
      return req.issueDescription ? (
        <div style={{ borderTop: '1px dashed #888', paddingTop: 6, marginTop: 4 }}>
          <div style={{ fontWeight: 700 }}>{t('receipt.issueDescribed', 'Issue described')}:</div>
          <div dir="auto" style={{ fontSize: 10 }}>{req.issueDescription}</div>
        </div>
      ) : null

    case 'workdone':
      return req.workDoneNote ? (
        <div style={{ borderTop: '1px dashed #888', paddingTop: 6, marginTop: 4 }}>
          <div style={{ fontWeight: 700 }}>{t('receipt.workDone', 'Work done')}:</div>
          <div dir="auto" style={{ fontSize: 10 }}>{req.workDoneNote}</div>
        </div>
      ) : null

    case 'notes':
      return cfg.customNotes || req.notes ? (
        <div style={{ borderTop: '1px dashed #888', paddingTop: 6, marginTop: 4, fontSize: 10 }}>
          {cfg.customNotes && <div dir="auto">{cfg.customNotes}</div>}
          {req.notes && <div dir="auto">{req.notes}</div>}
        </div>
      ) : null

    case 'tagline':
      return tagline ? <div dir="auto" style={{ textAlign: 'center', marginTop: 6 }}>{tagline}</div> : null

    case 'footer':
      return <div dir="auto" style={{ textAlign: 'center', fontWeight: 700, marginTop: 4 }}>{footer}</div>

    default:
      return null
  }
}

export function ThermalReceipt({ req, shop }: { req: Request; shop: Shop }) {
  const { i18n } = useTranslation()
  const cfg = shop.receiptConfig ?? {}
  const blocks = getBlocks(cfg)
  // Use the app language if receipt language is missing.
  const wanted = cfg.language && languages.some(l => l.code === cfg.language) ? cfg.language : activeLang(i18n)
  const tr = i18n.getFixedT(wanted)
  const dir = languages.find(l => l.code === wanted)?.dir ?? 'ltr'
  // Use Gregorian dates.
  const dateLocale = dateLocaleFor(wanted)

  return (
    <div
      id="thermal-receipt"
      dir={dir}
      style={{
        width: '80mm', padding: '8mm',
        fontFamily: '"Courier New", "Courier", monospace',
        fontSize: '11px', background: '#fff', color: '#000',
        border: '1px dashed #999', lineHeight: 1.5,
        textAlign: dir === 'rtl' ? 'right' : 'left',
      }}
    >
      <div>{tr('request.ticketNumber', 'Ticket #')}: <b>{shortId(req.id)}</b></div>
      {blocks
        .filter(b => b.visible)
        .map((b, i) => {
          const node = renderBlock(b.type, req, shop, cfg, tr, dateLocale)
          return node ? <div key={b.type + i}>{node}</div> : null
        })}
    </div>
  )
}
