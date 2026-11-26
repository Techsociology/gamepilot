import { describe, it, expect } from 'vitest'
import { isValidPhone, normalizePhone } from '../phone'

describe('normalizePhone (default country: Iran, +98)', () => {
  it.each([
    ['09140000000', '+989140000000'],
    ['9140000000', '+989140000000'],
    ['+989140000000', '+989140000000'],
    ['+98 914 000 0000', '+989140000000'],
    ['+98 0914 000 0000', '+989140000000'],
    ['00989140000000', '+989140000000'],
    ['021 1234 5678', '+982112345678'],
  ])('%s → %s', (input, expected) => expect(normalizePhone(input)).toBe(expected))

  it.each([
    ['+1 (916) 555-1234', '+19165551234'],
    ['+44 20 7946 0958', '+442079460958'],
    ['0019165551234', '+19165551234'],
  ])('keeps foreign number %s intact → %s', (input, expected) => expect(normalizePhone(input)).toBe(expected))
})

describe('isValidPhone', () => {
  it.each(['09140000000', '+19165551234', '+442079460958'])('accepts %s', v => expect(isValidPhone(v)).toBe(true))
  it.each(['', 'abc', '123', '+12', '+1234567890123456'])('rejects %j', v => expect(isValidPhone(v)).toBe(false))
})
