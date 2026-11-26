import { DEFAULT_COUNTRY_CODE } from './config'
import type { ShopInput } from './schemas'

function parseJson<T>(s: unknown, fallback: T): T {
  if (typeof s !== 'string' || !s) return fallback
  try { return JSON.parse(s) as T } catch { return fallback }
}

export function shopOut(row: any) {
  return {
    ...row,
    customConsoleModels: parseJson(row.customConsoleModels, []),
    hiddenBuiltinConsoles: parseJson(row.hiddenBuiltinConsoles, []),
    consoleStorageMap: parseJson(row.consoleStorageMap, {}),
    customPlatforms: parseJson(row.customPlatforms, []),
    modelPlatforms: parseJson(row.modelPlatforms, {}),
    receiptConfig: parseJson(row.receiptConfig, undefined),
    defaultCountryCode: DEFAULT_COUNTRY_CODE,
  }
}

export const productOut = (row: any) => ({
  ...row,
  platforms: parseJson(row.platforms, []),
  sizeByPlatform: parseJson(row.sizeByPlatform, {}),
})

export const requestOut = (row: any) => ({ ...row, games: parseJson(row.games, undefined) })
export const logOut = (row: any) => ({ ...row, partsUsed: parseJson(row.partsUsed, []) })

const json = (v: unknown) => (v === null ? null : JSON.stringify(v))

export function shopInputToColumns(b: ShopInput): Record<string, string | null | undefined> {
  return {
    name: b.name,
    address: b.address,
    phone: b.phone,
    email: b.email === undefined ? undefined : (b.email || null),
    logo: b.logo,
    customConsoleModels: b.customConsoleModels === undefined ? undefined : json(b.customConsoleModels ?? []),
    hiddenBuiltinConsoles: b.hiddenBuiltinConsoles === undefined ? undefined : json(b.hiddenBuiltinConsoles ?? []),
    consoleStorageMap: b.consoleStorageMap === undefined ? undefined : json(b.consoleStorageMap),
    customPlatforms: b.customPlatforms === undefined ? undefined : json(b.customPlatforms ?? []),
    modelPlatforms: b.modelPlatforms === undefined ? undefined : json(b.modelPlatforms),
    receiptLogo: b.receiptLogo === undefined ? undefined : (b.receiptLogo || null),
    receiptTagline: b.receiptTagline === undefined ? undefined : (b.receiptTagline || null),
    receiptFooter: b.receiptFooter === undefined ? undefined : (b.receiptFooter || null),
    receiptConfig: b.receiptConfig === undefined ? undefined : json(b.receiptConfig),
  }
}
