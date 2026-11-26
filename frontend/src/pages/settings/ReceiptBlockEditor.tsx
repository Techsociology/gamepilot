import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { TFunction } from 'i18next'
import type { ReceiptBlock, ReceiptBlockType } from '../../types'
import { RECEIPT_BLOCK_LABELS } from '../../types'
import { Toggle } from './Toggle'
import { languages } from '../../i18n/config'
import { activeLang } from '../../utils/lang'

const BLOCK_ICONS: Record<ReceiptBlockType, string> = {
  logo: '🖼️', header: '🏪', divider: '─────', date: '📅',
  customer: '👤', console: '🎮', games: '📋', issue: '🔧',
  workdone: '✅', notes: '📝', tagline: '✨', footer: '—',
}

export function ReceiptBlockEditor({
  blocks, onChange, logoPosition, onLogoPosition, receiptLang,
}: {
  receiptLang?: string
  blocks: ReceiptBlock[]
  onChange: (b: ReceiptBlock[]) => void
  logoPosition: 'left' | 'center' | 'right'
  onLogoPosition: (p: 'left' | 'center' | 'right') => void
}) {
  const { t, i18n } = useTranslation()
  // Editor uses app language; preview uses receipt language.
  const pvLang = receiptLang && languages.some(l => l.code === receiptLang) ? receiptLang : activeLang(i18n)
  const pvT = i18n.getFixedT(pvLang)
  const pvDir = languages.find(l => l.code === pvLang)?.dir ?? 'ltr'
  const dragIdx = useRef<number | null>(null)
  const [dragOver, setDragOver] = useState<number | null>(null)

  const move = (from: number, to: number) => {
    const next = [...blocks]
    const [item] = next.splice(from, 1)
    next.splice(to, 0, item)
    onChange(next)
  }

  const toggle = (i: number) => {
    onChange(blocks.map((b, idx) => idx === i ? { ...b, visible: !b.visible } : b))
  }

  return (
    <div style={{ display: 'flex', gap: 20, alignItems: 'flex-start', flexWrap: 'wrap' }}>

      <div style={{ flex: '1 1 260px', minWidth: 220 }}>
        <div style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 8 }}>
          {t('settings.dragReorderHint', 'Drag to reorder · toggle to show/hide')}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
          {blocks.map((b, i) => (
            <div
              key={b.type}
              draggable
              onDragStart={() => { dragIdx.current = i }}
              onDragOver={e => { e.preventDefault(); setDragOver(i) }}
              onDragLeave={() => setDragOver(null)}
              onDrop={() => {
                if (dragIdx.current !== null && dragIdx.current !== i) move(dragIdx.current, i)
                dragIdx.current = null; setDragOver(null)
              }}
              style={{
                display: 'flex', alignItems: 'center', gap: 10,
                padding: '7px 12px', borderRadius: 8,
                border: `1.5px solid ${dragOver === i ? 'var(--accent-mid)' : 'var(--border)'}`,
                background: dragOver === i ? 'var(--gradient-soft)' : b.visible ? 'var(--bg-soft)' : 'transparent',
                opacity: b.visible ? 1 : 0.4,
                cursor: 'grab', userSelect: 'none', transition: 'all .12s',
              }}
            >
              <span style={{ fontSize: 14, color: 'var(--muted)', flexShrink: 0 }}>⠿</span>
              <span style={{ fontSize: 20, flexShrink: 0 }}>{BLOCK_ICONS[b.type as ReceiptBlockType]}</span>
              <span style={{ flex: 1, fontSize: 13 }}>{t(`settings.block.${b.type}`, RECEIPT_BLOCK_LABELS[b.type as ReceiptBlockType])}</span>
              <Toggle label="" checked={b.visible} onChange={() => toggle(i)} />
            </div>
          ))}
        </div>
      </div>

      <div style={{ flex: '0 0 auto' }}>
        <div style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 8 }}>{t('common.preview', 'Preview')}</div>
        <div dir={pvDir} style={{
          textAlign: pvDir === 'rtl' ? 'right' : 'left',
          width: 230, padding: '10px 12px',
          fontFamily: '"Courier New", monospace', fontSize: 10,
          background: '#fff', color: '#000',
          border: '1px dashed #aaa', lineHeight: 1.5,
          boxShadow: '2px 2px 8px rgba(0,0,0,.08)',
        }}>
          <div style={{ marginBottom: 4, fontWeight: 700, fontSize: 11 }}>{pvT('request.ticketNumber', 'Ticket #')}: r1a2b3</div>
          {blocks.filter(b => b.visible).map((b, i) => (
            <PreviewBlock key={b.type + i} type={b.type as ReceiptBlockType} logoPosition={logoPosition} t={pvT} />
          ))}
        </div>
        {blocks.find(b => b.type === 'logo' && b.visible) && (
          <div style={{ marginTop: 10 }}>
            <div style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 5 }}>{t('settings.logoAlignment', 'Logo alignment')}</div>
            <div style={{ display: 'flex', gap: 6 }}>
              {(['left', 'center', 'right'] as const).map(pos => (
                <button
                  key={pos}
                  type="button"
                  onClick={() => onLogoPosition(pos)}
                  style={{
                    flex: 1, padding: '5px 0', borderRadius: 6, border: '1.5px solid',
                    borderColor: logoPosition === pos ? 'var(--accent-mid)' : 'var(--border)',
                    background: logoPosition === pos ? 'var(--gradient-soft)' : 'transparent',
                    cursor: 'pointer', fontSize: 11, fontWeight: 600, color: 'var(--text)',
                    textTransform: 'capitalize',
                  }}
                >{t(`common.${pos}`, pos)}</button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function PreviewBlock({ type, logoPosition, t }: { type: ReceiptBlockType; logoPosition: string; t: TFunction }) {
  const align = logoPosition === 'left' ? 'flex-start' : logoPosition === 'right' ? 'flex-end' : 'center'
  switch (type) {
    case 'logo': return (
      <div style={{ display: 'flex', justifyContent: align, margin: '4px 0' }}>
        <div style={{ width: 40, height: 18, background: '#e5e7eb', borderRadius: 3, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 8, color: '#666' }}>{t('settings.preview.logo', 'LOGO')}</div>
      </div>
    )
    case 'header': return (
      <div style={{ textAlign: 'center', marginBottom: 4 }}>
        <div style={{ fontWeight: 800, fontSize: 11 }}>{t('settings.preview.shopName', 'Your Shop Name')}</div>
        <div style={{ fontSize: 9, color: '#555' }}>{t('settings.preview.address', '123 Your Address')}</div>
        <div style={{ fontSize: 9, color: '#555' }}>+1 234 567 8900</div>
      </div>
    )
    case 'divider': return <div style={{ borderBottom: '1px dashed #000', margin: '4px 0' }} />
    case 'date': return <div style={{ fontSize: 9 }}>{t('common.date', 'Date')}: {new Date().toLocaleDateString()}</div>
    case 'customer': return <div style={{ fontSize: 9 }}>{t('settings.customer', 'Customer')}: Alex Mercer</div>
    case 'console': return <div style={{ fontSize: 9 }}>{t('receipt.console', 'Console')}: PS5 Slim (1 TB) · Jailbroken<br/>{t('receipt.type', 'Type')}: Game Install</div>
    case 'games': return (
      <div style={{ borderTop: '1px dashed #aaa', paddingTop: 3, marginTop: 3, fontSize: 9 }}>
        <div style={{ fontWeight: 700 }}>{t('request.games', 'Games')}:</div>
        <div>· Spider-Man 2</div>
        <div>· Elden Ring</div>
      </div>
    )
    case 'issue': return (
      <div style={{ borderTop: '1px dashed #aaa', paddingTop: 3, marginTop: 3, fontSize: 9 }}>
        <div style={{ fontWeight: 700 }}>{t('receipt.issue', 'Issue')}:</div>
        <div>{t('settings.preview.issue', 'Overheating after 10 min')}</div>
      </div>
    )
    case 'workdone': return (
      <div style={{ borderTop: '1px dashed #aaa', paddingTop: 3, marginTop: 3, fontSize: 9 }}>
        <div style={{ fontWeight: 700 }}>{t('receipt.workDone', 'Work done')}:</div>
        <div>{t('settings.preview.workDone', 'Replaced thermal paste')}</div>
      </div>
    )
    case 'notes': return (
      <div style={{ borderTop: '1px dashed #aaa', paddingTop: 3, marginTop: 3, fontSize: 9, color: '#444' }}>
        {t('settings.preview.warranty', 'Warranty: 30 days on all repairs.')}
      </div>
    )
    case 'tagline': return <div style={{ textAlign: 'center', fontSize: 9, marginTop: 3 }}>{t('settings.preview.tagline', 'Thank you for choosing us!')}</div>
    case 'footer': return <div style={{ textAlign: 'center', fontWeight: 700, fontSize: 9, marginTop: 3 }}>{t('settings.preview.footer', '— Your Shop —')}</div>
    default: return null
  }
}
