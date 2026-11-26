import { z } from 'zod'
import { BACKUP_VERSION, PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from '../../shared/constants'
import { isValidPhone } from './phone'

const STATUSES = ['pending', 'accepted', 'rejected', 'in_progress', 'ready', 'delivered'] as const
const StatusEnum = z.enum(STATUSES)

const password = z.string().min(PASSWORD_MIN_LENGTH, `Password must be at least ${PASSWORD_MIN_LENGTH} characters.`).max(PASSWORD_MAX_LENGTH)
const phone = z.string().min(5).max(30).refine(isValidPhone, 'Enter a valid phone number (use +country-code for non-local numbers).')
const optionalEmail = z.string().email().optional().or(z.literal(''))
const MAX_IMAGE_CHARS = 2_000_000
const isImageRef = (v: string) => v === '' || /^https?:\/\//i.test(v) || v.startsWith('data:image/')
const needsContact = (d: { email?: string; phone?: string }) => !!(d.email || d.phone)
const contactMsg = { message: 'Either email or phone is required.' }

export const LoginSchema = z.object({ identifier: z.string().min(1), password: z.string().min(1) })

export const RegisterSchema = z.object({
  name: z.string().min(1).max(120), email: optionalEmail, phone: phone.optional(), password,
}).refine(needsContact, contactMsg)

export const SetupSchema = z.object({
  name: z.string().min(1).max(120), email: optionalEmail, phone: phone.optional(), password,
  shopName: z.string().min(1).max(200),
}).refine(needsContact, contactMsg)

export const AccountSchema = z.object({
  currentPassword: z.string().min(1, 'currentPassword is required.'),
  newPassword: password.optional(),
  // undefined keeps; null or empty removes.
  email: z.string().email().or(z.literal('')).or(z.null()).optional(),
  phone: phone.or(z.literal('')).or(z.null()).optional(),
})

export const RequestCreateSchema = z.object({
  consoleModel: z.string().min(1).max(80),
  consoleStorageGb: z.number().int().positive().optional(),
  consoleType: z.enum(['jailbroken', 'psn_original']).optional(),
  consoleInfoNote: z.string().max(500).optional(),
  type: z.enum(['game_install', 'repair']),
  games: z.array(z.string().max(120)).max(100).optional(),
  storageFree: z.number().min(0).optional(),
  issueDescription: z.string().max(2000).optional(),
  customerNote: z.string().max(1000).optional(),
})

export const StatusSchema = z.object({ status: StatusEnum, note: z.string().max(500).optional() })

export const RequestPatchSchema = z.object({
  notes: z.string().max(2000).optional().nullable(),
  workDoneNote: z.string().max(2000).optional().nullable(),
})

export const ServiceLogSchema = z.object({
  note: z.string().max(2000).optional(),
  partsUsed: z.array(z.string().max(120)).max(50).optional(),
}).refine(d => !!d.note?.trim() || !!d.partsUsed?.length, { message: 'note or partsUsed is required.' })

const PlatformName = z.string().trim().min(1).max(40)

export const ProductSchema = z.object({
  name: z.string().min(1).max(200),
  description: z.string().max(1000).optional(),
  sizeGb: z.number().min(0).optional().nullable(),
  coverUrl: z.string().max(MAX_IMAGE_CHARS).refine(isImageRef, { message: 'coverUrl must be an http(s) URL or an image data: URI' }).optional().nullable(),
  gameType: z.enum(['jailbroken', 'psn_original']).optional().nullable(),
  platforms: z.array(PlatformName).max(30).optional().nullable(),
  sizeByPlatform: z.record(PlatformName, z.number().min(0)).optional().nullable(),
})

const jsonish = <T extends z.ZodTypeAny>(inner: T) =>
  z.preprocess(v => {
    if (typeof v !== 'string') return v
    try { return JSON.parse(v) } catch { return v }
  }, inner)

export const ShopSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  address: z.string().max(400).optional().nullable(),
  phone: z.string().max(40).optional().nullable(),
  email: z.string().email().optional().or(z.literal('')).nullable(),
  logo: z.string().max(MAX_IMAGE_CHARS).refine(v => !v || v.startsWith('data:image/'), { message: 'logo must be an image data: URI' }).optional().nullable(),
  customConsoleModels: jsonish(z.array(z.string().max(80)).max(200)).optional(),
  hiddenBuiltinConsoles: jsonish(z.array(z.string().max(80)).max(200)).optional(),
  consoleStorageMap: jsonish(z.record(z.string().max(80), z.array(z.number()))).optional().nullable(),
  customPlatforms: jsonish(z.array(PlatformName).max(30)).optional(),
  modelPlatforms: jsonish(z.record(z.string().max(80), PlatformName)).optional().nullable(),
  receiptLogo: z.string().max(MAX_IMAGE_CHARS).refine(isImageRef, { message: 'receiptLogo must be an http(s) URL or an image data: URI' }).optional().nullable(),
  receiptTagline: z.string().max(200).optional().nullable(),
  receiptFooter: z.string().max(500).optional().nullable(),
  receiptConfig: jsonish(z.object({
    blocks: z.array(z.object({
      id: z.string().max(80).optional(), type: z.string().max(40),
      enabled: z.boolean().optional(), visible: z.boolean().optional(),
      label: z.string().max(200).optional(), content: z.string().max(2000).optional(),
    }).passthrough()).max(50).optional(),
  }).passthrough()).optional().nullable(),
})
export type ShopInput = z.infer<typeof ShopSchema>

// Allow flexible backup logos.
const BackupShopSchema = ShopSchema.extend({
  logo: z.string().optional().nullable(),
  receiptLogo: z.string().optional().nullable(),
})

const isoDate = z.string().refine(v => !Number.isNaN(Date.parse(v)), 'invalid date')

export const BACKUP_FORMAT = 'gamepilot-shop-backup'
export { BACKUP_VERSION }

export const BackupSchema = z.object({
  format: z.literal(BACKUP_FORMAT),
  version: z.number().int().min(1).max(BACKUP_VERSION).optional(),
  shop: BackupShopSchema.optional(),
  requests: z.array(z.object({
    id: z.string().min(1), customerId: z.string().min(1), customerName: z.string(),
    consoleModel: z.string().min(1).max(80), type: z.enum(['game_install', 'repair']),
    status: StatusEnum, createdAt: isoDate, updatedAt: isoDate,
    games: z.array(z.string()).optional().nullable(),
  }).passthrough()).max(50000).optional(),
  products: z.array(z.object({
    id: z.string().min(1), name: z.string().min(1),
    platforms: z.array(PlatformName).max(30).optional().nullable(),
    sizeByPlatform: z.record(PlatformName, z.number().min(0)).optional().nullable(),
  }).passthrough()).max(50000).optional(),
  serviceLogs: z.array(z.object({ id: z.string().min(1), requestId: z.string().min(1) }).passthrough()).optional(),
  customerNotes: z.array(z.object({ customerId: z.string().min(1), note: z.string() }).passthrough()).optional(),
  statusHistory: z.array(z.object({
    id: z.string().min(1), requestId: z.string().min(1), status: StatusEnum, changedAt: isoDate,
  }).passthrough()).max(50000).optional(),
}).passthrough()
