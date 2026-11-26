import { useTranslation } from 'react-i18next'

/** Select available platforms and optional sizes. */
export function PlatformPicker({ platforms, selected, sizes, onChange, compact }: {
  platforms: string[]
  selected: string[]
  sizes: Record<string, string>
  onChange: (selected: string[], sizes: Record<string, string>) => void
  compact?: boolean
}) {
  const { t } = useTranslation()
  const toggle = (p: string) =>
    onChange(selected.includes(p) ? selected.filter(x => x !== p) : [...selected, p], sizes)
  const setSize = (p: string, v: string) => onChange(selected, { ...sizes, [p]: v })

  return (
    <div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: compact ? 6 : 10 }}>
        {platforms.map(p => {
          const on = selected.includes(p)
          return (
            <div key={p} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '4px 8px', borderRadius: 8, border: '1.5px solid var(--border)', background: on ? 'var(--bg-soft)' : 'transparent' }}>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 5, margin: 0, cursor: 'pointer', fontSize: 13 }}>
                <input type="checkbox" checked={on} onChange={() => toggle(p)} style={{ width: 'auto' }} />
                {p}
              </label>
              {on && (
                <input type="number" min="0" step="0.1" value={sizes[p] ?? ''} onChange={e => setSize(p, e.target.value)}
                  placeholder={t('shop.platformSizePlaceholder', 'GB')} aria-label={t('shop.platformSize', 'Size on {{platform}} (GB)', { platform: p })}
                  style={{ width: 70 }} />
              )}
            </div>
          )
        })}
      </div>
      <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 4 }}>
        {t('shop.platformsHint', 'Nothing ticked = offered on every platform. An empty size uses the general size.')}
      </div>
    </div>
  )
}

export function platformFields(selected: string[], sizes: Record<string, string>) {
  const sizeByPlatform: Record<string, number> = {}
  for (const p of selected) {
    const n = Number(sizes[p])
    if (sizes[p] !== undefined && sizes[p] !== '' && Number.isFinite(n) && n >= 0) sizeByPlatform[p] = n
  }
  return { platforms: selected, sizeByPlatform }
}

export function platformState(p: { platforms?: string[]; sizeByPlatform?: Record<string, number> }) {
  const sizes: Record<string, string> = {}
  for (const [k, v] of Object.entries(p.sizeByPlatform ?? {})) sizes[k] = String(v)
  return { selected: p.platforms ?? [], sizes }
}
