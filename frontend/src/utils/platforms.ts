import type { Product, Shop } from '../types'

/** Default platforms; owners can add more. */
const BUILTIN_PLATFORMS = ['PS3', 'PS4', 'PS5']

type ShopPlatformData = Pick<Shop, 'customPlatforms' | 'modelPlatforms'> | null | undefined

export function allPlatforms(shop: ShopPlatformData): string[] {
  const out = [...BUILTIN_PLATFORMS]
  for (const p of shop?.customPlatforms ?? []) {
    if (!out.some(x => x.toLowerCase() === p.toLowerCase())) out.push(p)
  }
  return out
}

/** Prefer manual assignment; otherwise detect from the model name. */
export function platformOfModel(model: string, shop: ShopPlatformData): string | null {
  const mapped = shop?.modelPlatforms?.[model]
  if (mapped) return mapped
  const name = model.trim().toLowerCase()
  // Match longer platform names first.
  const byLength = [...allPlatforms(shop)].sort((a, b) => b.length - a.length)
  for (const p of byLength) {
    const pl = p.toLowerCase()
    if (name === pl || name.startsWith(pl + ' ')) return p
  }
  return null
}

/** No platform restriction means available everywhere. */
export function isOfferedOn(game: Product, platform: string | null): boolean {
  const list = game.platforms ?? []
  if (list.length === 0) return true
  return platform !== null && list.includes(platform)
}

/** Use platform size, then general size. */
export function sizeOn(game: Product, platform: string | null): number | null {
  const own = platform ? game.sizeByPlatform?.[platform] : undefined
  if (own !== undefined && own !== null) return own
  return game.sizeGb ?? null
}
