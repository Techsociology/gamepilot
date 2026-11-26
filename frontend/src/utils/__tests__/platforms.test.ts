import { describe, it, expect } from 'vitest'
import { allPlatforms, platformOfModel, isOfferedOn, sizeOn } from '../platforms'
import type { Product } from '../../types'

const shop = { customPlatforms: ['Xbox Series', 'Xbox'], modelPlatforms: { 'Series X': 'Xbox Series' } }
const game = (g: Partial<Product>): Product => ({ id: '1', name: 'G', ...g })

describe('platforms', () => {
  it('lists built-in platforms first and never duplicates', () => {
    expect(allPlatforms({ customPlatforms: ['ps5', 'Switch'] })).toEqual(['PS3', 'PS4', 'PS5', 'Switch'])
    expect(allPlatforms(null)).toEqual(['PS3', 'PS4', 'PS5'])
  })
  it('reads the platform from the model name', () => {
    expect(platformOfModel('PS5 Slim', shop)).toBe('PS5')
    expect(platformOfModel('ps4 pro', shop)).toBe('PS4')
    expect(platformOfModel('PS5 Fat (CFI-1000A)', shop)).toBe('PS5')
  })
  it('an explicit assignment wins, and the longest platform name matches', () => {
    expect(platformOfModel('Series X', shop)).toBe('Xbox Series')
    expect(platformOfModel('Xbox Series S', shop)).toBe('Xbox Series')
    expect(platformOfModel('Xbox One', shop)).toBe('Xbox')
  })
  it('returns null for an unknown model', () => {
    expect(platformOfModel('Mystery Box', shop)).toBeNull()
    expect(platformOfModel('PS50', shop)).toBeNull()
  })
  it('no platform list means offered everywhere', () => {
    expect(isOfferedOn(game({}), 'PS5')).toBe(true)
    expect(isOfferedOn(game({ platforms: [] }), null)).toBe(true)
  })
  it('a restricted game is offered only on its platforms', () => {
    const g = game({ platforms: ['PS5'] })
    expect(isOfferedOn(g, 'PS5')).toBe(true)
    expect(isOfferedOn(g, 'PS4')).toBe(false)
    expect(isOfferedOn(g, null)).toBe(false)
  })
  it('size: platform size, else general size, else null', () => {
    const g = game({ sizeGb: 60, sizeByPlatform: { PS5: 85 } })
    expect(sizeOn(g, 'PS5')).toBe(85)
    expect(sizeOn(g, 'PS4')).toBe(60)
    expect(sizeOn(g, null)).toBe(60)
    expect(sizeOn(game({}), 'PS5')).toBeNull()
    expect(sizeOn(game({ sizeByPlatform: { PS5: 0 } }), 'PS5')).toBe(0)
  })
})
