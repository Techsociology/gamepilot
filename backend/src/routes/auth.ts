import { Router } from 'express'
import { randomUUID } from 'crypto'
import { db, updateFields } from '../db'
import { asyncHandler, HttpError, isUniqueViolation, validate } from '../http'
import { AccountSchema, LoginSchema, RegisterSchema, SetupSchema } from '../schemas'
import { authLimiter, authMiddleware, dummyVerify, hashPassword, signToken, verifyPassword } from '../auth'
import { normalizePhone } from '../phone'

const router = Router()
const publicUser = (u: any) => ({ id: u.id, name: u.name, email: u.email, phone: u.phone, role: u.role })
const DUP_MSG = 'Email or phone already registered.'

const hasOwner = () => !!db.prepare(`SELECT 1 FROM users WHERE role = 'shop_owner' AND deletedAt IS NULL LIMIT 1`).get()

router.post('/login', authLimiter, asyncHandler(async (req, res) => {
  const body = validate(LoginSchema, req.body)
  const lookup = body.identifier.includes('@') ? body.identifier.toLowerCase().trim() : normalizePhone(body.identifier)
  const user = db.prepare('SELECT * FROM users WHERE (email = ? OR phone = ?) AND deletedAt IS NULL').get(lookup, lookup) as any
  const ok = user ? await verifyPassword(body.password, user.password) : await dummyVerify(body.password)
  if (!user || !ok) throw new HttpError(401, 'Invalid credentials.', 'invalid_credentials')
  res.json({ user: publicUser(user), token: signToken(user) })
}))

router.post('/register', authLimiter, asyncHandler(async (req, res) => {
  const body = validate(RegisterSchema, req.body)
  const phone = body.phone ? normalizePhone(body.phone) : null
  const email = body.email ? body.email.toLowerCase().trim() : null

  const dup = db.prepare(
    `SELECT 1 FROM users WHERE deletedAt IS NULL AND ((? IS NOT NULL AND email = ?) OR (? IS NOT NULL AND phone = ?))`,
  ).get(email, email, phone, phone)
  if (dup) throw new HttpError(409, DUP_MSG, 'already_registered')

  const id = randomUUID()
  const hashed = await hashPassword(body.password)
  try {
    db.prepare('INSERT INTO users (id, name, email, phone, password, role) VALUES (?, ?, ?, ?, ?, ?)')
      .run(id, body.name, email, phone, hashed, 'customer')
  } catch (e) {
    if (isUniqueViolation(e)) throw new HttpError(409, DUP_MSG, 'already_registered')
    throw e
  }
  const user = { id, name: body.name, email, phone, role: 'customer' }
  res.json({ user, token: signToken(user) })
}))

router.get('/setup-status', (_req, res) => res.json({ needsSetup: !hasOwner() }))

router.post('/setup', authLimiter, asyncHandler(async (req, res) => {
  const body = validate(SetupSchema, req.body)
  const ALREADY = 'Shop owner already exists. Setup is complete.'
  if (hasOwner()) throw new HttpError(409, ALREADY, 'setup_complete')

  const phone = body.phone ? normalizePhone(body.phone) : null
  const email = body.email ? body.email.toLowerCase().trim() : null
  const hashed = await hashPassword(body.password)
  const userId = randomUUID()
  const shopId = randomUUID()

  try {
    // Prevent simultaneous setup requests.
    db.transaction(() => {
      if (hasOwner()) throw new HttpError(409, ALREADY, 'setup_complete')
      db.prepare(`INSERT INTO shop (id, name, address, phone, customConsoleModels, hiddenBuiltinConsoles) VALUES (?, ?, '', '', '[]', '[]')`)
        .run(shopId, body.shopName)
      db.prepare('INSERT INTO users (id, name, email, phone, password, role, tokenVersion) VALUES (?, ?, ?, ?, ?, ?, 0)')
        .run(userId, body.name, email, phone, hashed, 'shop_owner')
    })()
  } catch (e) {
    if (isUniqueViolation(e)) throw new HttpError(409, DUP_MSG, 'already_registered')
    throw e
  }
  const user = { id: userId, name: body.name, email, phone, role: 'shop_owner' }
  res.json({ user, token: signToken(user) })
}))

router.patch('/account', authLimiter, authMiddleware, asyncHandler(async (req, res) => {
  const body = validate(AccountSchema, req.body)
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user!.id) as any
  if (!user) throw new HttpError(404, 'User not found.', 'user_not_found')
  if (!(await verifyPassword(body.currentPassword, user.password))) throw new HttpError(400, 'Current password is incorrect.', 'wrong_current_password')

  const values: Record<string, unknown> = {}
  if (body.email !== undefined) values.email = body.email ? body.email.toLowerCase().trim() : null
  if (body.phone !== undefined) values.phone = body.phone ? normalizePhone(body.phone) : null
  const finalEmail = 'email' in values ? values.email : user.email
  const finalPhone = 'phone' in values ? values.phone : user.phone
  if (!finalEmail && !finalPhone) throw new HttpError(400, 'An account needs an email or a phone number.', 'contact_required')
  if (body.newPassword) {
    values.password = await hashPassword(body.newPassword)
    values.tokenVersion = (user.tokenVersion ?? 0) + 1
  }
  try {
    updateFields('users', 'id', user.id, values)
  } catch (e) {
    if (isUniqueViolation(e)) throw new HttpError(409, 'That email or phone is already in use.', 'already_registered')
    throw e
  }
  const fresh = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id) as any
  res.json({ success: true, user: publicUser(fresh), ...(body.newPassword ? { token: signToken(fresh) } : {}) })
}))

export default router
