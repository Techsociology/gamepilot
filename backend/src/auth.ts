import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import rateLimit from 'express-rate-limit'
import type { NextFunction, Request, Response } from 'express'
import { db } from './db'
import { BCRYPT_ROUNDS, JWT_SECRET, TOKEN_TTL } from './config'
import { HttpError } from './http'

interface AuthUser {
  id: string
  email: string | null
  phone: string | null
  role: 'customer' | 'shop_owner'
  tv: number
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request { user?: AuthUser | null }
  }
}

// Count failed logins per client IP.
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many attempts. Please try again in 15 minutes.', code: 'rate_limited' },
})

export const hashPassword = (plain: string) => bcrypt.hash(plain, BCRYPT_ROUNDS)
export const verifyPassword = (plain: string, stored: string) => bcrypt.compare(plain, stored)

let dummyHash: Promise<string> | null = null
/** Use bcrypt for unknown accounts to prevent account detection. */
export async function dummyVerify(plain: string): Promise<false> {
  dummyHash ??= hashPassword('gamepilot-dummy')
  await bcrypt.compare(plain, await dummyHash)
  return false
}

export function signToken(u: { id: string; email: string | null; phone: string | null; role: string; tokenVersion?: number }) {
  return jwt.sign(
    { id: u.id, email: u.email, phone: u.phone, role: u.role, tv: u.tokenVersion ?? 0 },
    JWT_SECRET,
    { expiresIn: TOKEN_TTL },
  )
}

/** Verify the token and account version. */
function authenticate(req: Request): AuthUser | null {
  const auth = req.headers.authorization
  if (!auth?.startsWith('Bearer ')) return null
  try {
    const payload = jwt.verify(auth.slice(7), JWT_SECRET) as AuthUser
    const row = db.prepare('SELECT tokenVersion, deletedAt FROM users WHERE id = ?').get(payload.id) as
      | { tokenVersion: number; deletedAt: string | null } | undefined
    if (!row || row.deletedAt || (payload.tv ?? 0) !== row.tokenVersion) return null
    return payload
  } catch {
    return null
  }
}

export function authMiddleware(req: Request, _res: Response, next: NextFunction) {
  const user = authenticate(req)
  if (!user) return next(new HttpError(401, req.headers.authorization ? 'Invalid or expired token.' : 'Missing token.', 'session_expired'))
  req.user = user
  next()
}

export function requireShopOwner(req: Request, _res: Response, next: NextFunction) {
  if (req.user?.role !== 'shop_owner') return next(new HttpError(403, 'Shop owner access required.', 'owner_required'))
  next()
}

type RequestRow = { customerId: string }
export const canViewRequest = (user: AuthUser, row: RequestRow) =>
  user.role === 'shop_owner' || row.customerId === user.id
export const canEditRequest = (user: AuthUser) => user.role === 'shop_owner'
