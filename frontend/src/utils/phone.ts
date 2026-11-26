// Apply phone rules using the shop's country.
import { DEFAULT_COUNTRY_CODE, isValidPhone as isValid, normalizePhone as normalize } from '../../../shared/phone'

// Prefer the server country code; use env as fallback.
let countryCode =
  ((import.meta.env.VITE_DEFAULT_COUNTRY_CODE as string | undefined) ?? '').replace(/\D/g, '') || DEFAULT_COUNTRY_CODE

export function setDefaultCountryCode(code: string | undefined) {
  const digits = (code ?? '').replace(/\D/g, '')
  if (digits) countryCode = digits
}

export const normalizePhone = (raw: string) => normalize(raw, countryCode)
export const isValidPhone = (raw: string) => isValid(raw, countryCode)
