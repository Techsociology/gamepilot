import { describe, it, expect } from 'vitest'
import { coverage, directionOf, flattenKeys, isIncluded, MIN_COVERAGE } from '../coverage'

const en = { a: 'A', b: { c: 'C', d: 'D' }, n_one: '{{count}} item', n_other: '{{count}} items' }

describe('coverage', () => {
  it('counts plural forms as one string', () => expect(flattenKeys(en).size).toBe(4))
  it('is 1 for identical files', () => expect(coverage(en, en)).toBe(1))
  it('ignores empty strings and extra keys', () => {
    expect(coverage(en, { a: 'x', b: { c: '' }, zzz: 'extra' })).toBe(0.25)
  })
  it('offers a language from 70% up, but always English', () => {
    expect(isIncluded('de', MIN_COVERAGE)).toBe(true)
    expect(isIncluded('de', MIN_COVERAGE - 0.01)).toBe(false)
    expect(isIncluded('en', 0)).toBe(true)
  })
  it('knows right-to-left languages', () => {
    expect(directionOf('fa')).toBe('rtl')
    expect(directionOf('ar')).toBe('rtl')
    expect(directionOf('en')).toBe('ltr')
    expect(directionOf('de')).toBe('ltr')
  })
})
