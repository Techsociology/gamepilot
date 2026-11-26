import { join, resolve } from 'path'

export const JWT_SECRET = process.env.JWT_SECRET ?? ''
export const BCRYPT_ROUNDS = 12
export const TOKEN_TTL = '2h'
export const PORT = process.env.PORT || 4000
export const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || undefined

export const DEFAULT_COUNTRY_CODE = (process.env.DEFAULT_COUNTRY_CODE ?? '').replace(/\D/g, '') || '98'

export function trustProxySetting(): boolean | number | string {
  const v = process.env.TRUST_PROXY
  if (v === undefined || v === '') return 'loopback'
  if (v === 'true') return true
  if (v === 'false') return false
  return /^\d+$/.test(v) ? Number(v) : v
}

// Source and compiled paths differ.
const inDist = /[\\/]dist[\\/]/.test(__dirname)
const BACKEND_ROOT = resolve(__dirname, inDist ? '../../..' : '..')

export function resolveDbPath(): string {
  const url = process.env.DATABASE_URL
  if (!url) return join(BACKEND_ROOT, 'gamepilot.sqlite')
  let p = url.replace(/^sqlite:\/\//, '')
  if (/^\/[A-Za-z]:/.test(p)) p = p.slice(1)
  return p
}

const positive = (v: string | undefined, fallback: number) => (Number(v) > 0 ? Number(v) : fallback)
export const BACKUP_ENABLED = process.env.BACKUP_ENABLED === 'true'
export const BACKUP_DIR = process.env.BACKUP_DIR || join(BACKEND_ROOT, 'backups')
export const BACKUP_INTERVAL_HOURS = positive(process.env.BACKUP_INTERVAL_HOURS, 24)
export const BACKUP_KEEP = Math.floor(positive(process.env.BACKUP_KEEP, 14))
