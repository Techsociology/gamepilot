// Shared phone helpers; local numbers use the default country code.

export const DEFAULT_COUNTRY_CODE = '98'

export function normalizePhone(raw: string, defaultCountryCode: string = DEFAULT_COUNTRY_CODE): string {
  let p = raw.trim().replace(/[\s\-().]/g, '')
  if (p.startsWith('00')) p = '+' + p.slice(2)

  if (p.startsWith('+')) {
    // Remove accidental trunk zeros from international numbers.
    const prefix = '+' + defaultCountryCode
    if (p.startsWith(prefix + '0')) p = prefix + p.slice(prefix.length + 1)
    return p
  }

  if (/^0\d+$/.test(p)) return '+' + defaultCountryCode + p.slice(1)
  if (defaultCountryCode === '98' && /^9\d{9}$/.test(p)) return '+98' + p
  return p
}

/** Check valid E.164 format. */
export function isValidPhone(raw: string, defaultCountryCode: string = DEFAULT_COUNTRY_CODE): boolean {
  return /^\+\d{7,15}$/.test(normalizePhone(raw, defaultCountryCode))
}
