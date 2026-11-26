export type Role = 'customer' | 'shop_owner'
export type RequestType = 'game_install' | 'repair'
export type RequestStatus = 'pending' | 'accepted' | 'rejected' | 'in_progress' | 'ready' | 'delivered'
export type ConsoleType = 'jailbroken' | 'psn_original'
export type GameType = 'jailbroken' | 'psn_original'

export interface User {
  id: string
  name: string
  email?: string
  phone?: string
  role: Role
}

export interface Shop {
  id: string
  name: string
  address: string
  phone: string
  email?: string
  logo?: string | null
  customConsoleModels?: string[]
  hiddenBuiltinConsoles?: string[]
  consoleStorageMap?: Record<string, number[]>
  /** Extra owner-defined platforms. */
  customPlatforms?: string[]
  /** Server-provided default country code. */
  defaultCountryCode?: string
  /** Manual model-to-platform mapping. */
  modelPlatforms?: Record<string, string>
  receiptLogo?: string | null
  receiptTagline?: string
  receiptFooter?: string
  receiptConfig?: ReceiptConfig
}

export type ReceiptBlockType =
  | 'logo' | 'header' | 'divider' | 'date' | 'customer'
  | 'console' | 'games' | 'issue' | 'workdone' | 'notes' | 'tagline' | 'footer'

export interface ReceiptBlock {
  type: ReceiptBlockType
  visible: boolean
}

export interface ReceiptConfig {
  blocks?: ReceiptBlock[]
  logoPosition?: 'left' | 'center' | 'right'
  customNotes?: string
  /** Receipt language; empty means app language. */
  language?: string
}

export const DEFAULT_RECEIPT_BLOCKS: ReceiptBlock[] = [
  { type: 'logo',     visible: true },
  { type: 'header',   visible: true },
  { type: 'divider',  visible: true },
  { type: 'date',     visible: true },
  { type: 'customer', visible: true },
  { type: 'console',  visible: true },
  { type: 'games',    visible: true },
  { type: 'issue',    visible: true },
  { type: 'workdone', visible: true },
  { type: 'notes',    visible: true },
  { type: 'tagline',  visible: true },
  { type: 'footer',   visible: true },
]

export const RECEIPT_BLOCK_LABELS: Record<ReceiptBlockType, string> = {
  logo:     'Shop Logo',
  header:   'Shop Header (name, address, phone)',
  divider:  'Divider Line',
  date:     'Date & Time',
  customer: 'Customer Name',
  console:  'Console Details',
  games:    'Games List',
  issue:    'Issue Description',
  workdone: 'Work Done Note',
  notes:    'Custom Notes',
  tagline:  'Tagline',
  footer:   'Footer Text',
}

export interface Request {
  id: string
  customerId: string
  customerName: string
  customerPhone?: string
  consoleModel: string
  consoleStorageGb?: number
  consoleType?: ConsoleType
  consoleInfoNote?: string
  type: RequestType
  status: RequestStatus
  games?: string[]
  storageFree?: number | null
  issueDescription?: string
  workDoneNote?: string
  customerNote?: string
  notes?: string
  createdAt: string
  updatedAt: string
}

export interface StatusHistoryEntry {
  id: string
  requestId: string
  status: RequestStatus
  changedAt: string
  note?: string
  changedBy?: string
}

export interface CustomerNote {
  customerId: string
  note: string
  updatedAt: string
}

export interface Product {
  id: string
  name: string
  description?: string
  sizeGb?: number | null
  coverUrl?: string | null
  gameType?: GameType
  /** Available platforms; empty means all. */
  platforms?: string[]
  /** Platform size, falling back to sizeGb. */
  sizeByPlatform?: Record<string, number>
}

export interface ServiceLog {
  id: string
  requestId: string
  note: string
  partsUsed: string[]
  createdAt: string
}

export const BUILTIN_CONSOLES = [
  'PS5 Fat', 'PS5 Slim', 'PS5 Pro', 'PS5 Digital',
  'PS4 Fat', 'PS4 Slim', 'PS4 Pro',
  'PS3 Slim',
]

