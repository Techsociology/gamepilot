import { DEFAULT_COUNTRY_CODE } from './config'
import * as shared from '../../shared/phone'

export const normalizePhone = (raw: string) => shared.normalizePhone(raw, DEFAULT_COUNTRY_CODE)
export const isValidPhone = (raw: string) => shared.isValidPhone(raw, DEFAULT_COUNTRY_CODE)
