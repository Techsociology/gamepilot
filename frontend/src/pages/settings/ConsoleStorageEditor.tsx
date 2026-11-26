import { useState } from 'react'
import { useTranslation } from 'react-i18next'

export function ConsoleStorageEditor({
  options,
  onChange,
}: {
  options: number[]
  onChange: (opts: number[]) => void
}) {
  const { t } = useTranslation()
  const [input, setInput] = useState('')

  const add = () => {
    const val = parseInt(input)
    if (!val || val <= 0 || options.includes(val)) { setInput(''); return }
    onChange([...options, val].sort((a, b) => a - b))
    setInput('')
  }

  const remove = (gb: number) => onChange(options.filter(x => x !== gb))

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {options.length === 0 && (
          <span style={{ fontSize: 12, color: 'var(--muted)' }}>{t('settings.noStorageOptions', 'No storage options yet')}</span>
        )}
        {options.map(gb => (
          <span key={gb} style={{
            display: 'inline-flex', alignItems: 'center', gap: 4,
            padding: '3px 10px', borderRadius: 20, fontSize: 12, fontWeight: 600,
            background: 'var(--gradient-soft)', border: '1px solid var(--border)',
          }}>
            {gb >= 1024 ? `${(gb / 1024).toFixed(0)} TB` : `${gb} GB`}
            <button type="button" onClick={() => remove(gb)}
              style={{ background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer', fontWeight: 700, padding: 0, lineHeight: 1 }}>×</button>
          </span>
        ))}
      </div>
      <div style={{ display: 'flex', gap: 6 }}>
        <input
          type="number"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), add())}
          placeholder={t('settings.gbPlaceholder', 'GB (e.g. 825)')}
          style={{ maxWidth: 130 }}
        />
        <button type="button" className="btn-ghost" style={{ padding: '6px 12px', fontSize: 13 }} onClick={add}>{t('common.add', 'Add')}</button>
      </div>
    </div>
  )
}
