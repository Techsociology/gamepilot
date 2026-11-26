// Check available languages without external dependencies.

export const MIN_COVERAGE = 0.7
const ALWAYS_INCLUDED = ['en']

const RTL = new Set(['ar', 'fa', 'he', 'ur', 'ps', 'ku', 'ckb', 'dv', 'yi', 'sd', 'ug'])

const baseKey = (k: string) => k.replace(/_(zero|one|two|few|many|other)$/, '')

export function flattenKeys(obj: unknown, prefix = ''): Set<string> {
  const out = new Set<string>()
  if (obj && typeof obj === 'object') {
    for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
      if (v && typeof v === 'object') flattenKeys(v, prefix + k + '.').forEach(x => out.add(x))
      else if (typeof v === 'string' && v.trim() !== '') out.add(baseKey(prefix + k))
    }
  }
  return out
}

export function coverage(source: unknown, translation: unknown): number {
  const src = flattenKeys(source)
  if (src.size === 0) return 1
  const have = flattenKeys(translation)
  let n = 0
  src.forEach(k => { if (have.has(k)) n++ })
  return n / src.size
}

export function isIncluded(code: string, cov: number): boolean {
  return ALWAYS_INCLUDED.includes(code) || cov >= MIN_COVERAGE
}

export function nativeName(code: string): string {
  try {
    const name = new Intl.DisplayNames([code], { type: 'language' }).of(code)
    if (name) return name.charAt(0).toLocaleUpperCase(code) + name.slice(1)
  } catch { /* Unknown language. */ }
  return code.toUpperCase()
}

export function directionOf(code: string): 'ltr' | 'rtl' {
  try {
    const loc = new Intl.Locale(code) as Intl.Locale & { textInfo?: { direction?: string }; getTextInfo?: () => { direction?: string } }
    const dir = loc.getTextInfo?.().direction ?? loc.textInfo?.direction
    if (dir === 'rtl' || dir === 'ltr') return dir
  } catch { /* Continue to the next case. */ }
  return RTL.has(code.split('-')[0]) ? 'rtl' : 'ltr'
}
