import type { DataProvider, AuthResult, RegisterOptions, ShopUser } from './DataProvider'
import type { User, Shop, Request, Product, RequestStatus, ServiceLog, CustomerNote, StatusHistoryEntry } from '../types'

function load<T>(key: string, fallback: T): T {
  try { const v = localStorage.getItem('gp_' + key); return v ? JSON.parse(v) : fallback } catch { return fallback }
}
function save(key: string, val: unknown) { localStorage.setItem('gp_' + key, JSON.stringify(val)) }
function uid() { return Math.random().toString(36).slice(2, 9) }

export class MockProvider implements DataProvider {
  private users: (User & { password: string })[] = load('users', [])
  private shops: Shop[] = load('shops', [])
  private requests: Request[] = load('requests', [])
  private products: Product[] = load('products', [])
  private serviceLogs: ServiceLog[] = load('serviceLogs', [])
  private customerNotes: CustomerNote[] = load('customerNotes', [])
  private statusHistory: StatusHistoryEntry[] = load('statusHistory', [])

  private persist() {
    save('users', this.users); save('shops', this.shops)
    save('requests', this.requests); save('products', this.products)
    save('serviceLogs', this.serviceLogs)
    save('customerNotes', this.customerNotes)
    save('statusHistory', this.statusHistory)
  }

  async getSetupStatus(): Promise<{ needsSetup: boolean }> {
    const hasOwner = this.users.some(u => u.role === 'shop_owner')
    return { needsSetup: !hasOwner }
  }

  async setup(opts: { name: string; email?: string; phone?: string; password: string; shopName: string }): Promise<AuthResult> {
    const hasOwner = this.users.some(u => u.role === 'shop_owner')
    if (hasOwner) throw new Error('Shop owner already exists. Setup is complete.')
    const shop: Shop = {
      id: 's' + uid(), name: opts.shopName, address: '', phone: '',
      customConsoleModels: [],
    }
    this.shops.push(shop)
    const u: User & { password: string } = {
      id: uid(), name: opts.name,
      email: opts.email ? opts.email.toLowerCase().trim() : undefined,
      phone: opts.phone,
      password: opts.password,
      role: 'shop_owner',
    }
    this.users.push(u)
    this.persist()
    const { password: _, ...user } = u
    return { user, token: 'mock-' + u.id }
  }

  async login(identifier: string, password: string): Promise<AuthResult> {
    const id = identifier.toLowerCase().trim()
    const u = this.users.find(x => (x.email?.toLowerCase() === id || x.phone === identifier) && x.password === password)
    if (!u) throw new Error('Invalid credentials.')
    const { password: _, ...user } = u
    return { user, token: 'mock-' + u.id }
  }

  async register(opts: RegisterOptions): Promise<AuthResult> {
    const { name, email, phone, password } = opts
    if (!email && !phone) throw new Error('Either email or phone is required.')
    const normalizedEmail = email ? email.toLowerCase().trim() : undefined
    if (normalizedEmail && this.users.find(x => x.email?.toLowerCase() === normalizedEmail)) throw new Error('Email already registered.')
    if (phone && this.users.find(x => x.phone === phone)) throw new Error('Phone already registered.')
    const u: User & { password: string } = { id: uid(), name, email: normalizedEmail, phone, password, role: 'customer' }
    this.users.push(u); this.persist()
    const { password: _, ...user } = u
    return { user, token: 'mock-' + u.id }
  }

  private sessionUser() {
    const id = (localStorage.getItem('gp_token') || '').replace('mock-', '')
    return this.users.find(u => u.id === id) ?? null
  }
  private canSee(r: Request) {
    const u = this.sessionUser()
    return !!u && (u.role === 'shop_owner' || r.customerId === u.id)
  }

  async getRequests() { return this.requests.filter(r => this.canSee(r)) }
  async getRequest(id: string) { const r = this.requests.find(x => x.id === id); return r && this.canSee(r) ? r : null }

  async createRequest(data: Partial<Request>): Promise<Request> {
    const r: Request = {
      id: uid(), customerId: data.customerId!, customerName: data.customerName!,
      customerPhone: data.customerPhone, consoleModel: data.consoleModel!,
      consoleStorageGb: data.consoleStorageGb, consoleType: data.consoleType,
      consoleInfoNote: data.consoleInfoNote, type: data.type!, status: 'pending',
      games: data.games, storageFree: data.storageFree,
      issueDescription: data.issueDescription,
      createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
    }
    this.requests.unshift(r)
    this.statusHistory.push({ id: 'sh' + uid(), requestId: r.id, status: 'pending', changedAt: r.createdAt })
    this.persist(); return r
  }

  async updateRequestStatus(id: string, status: RequestStatus, note?: string) {
    const r = this.requests.find(x => x.id === id); if (!r) throw new Error('Not found.')
    r.status = status; r.updatedAt = new Date().toISOString()
    this.statusHistory.push({ id: 'sh' + uid(), requestId: id, status, changedAt: new Date().toISOString(), ...(note ? { note } : {}) })
    this.persist(); return r
  }

  async updateRequest(id: string, data: Partial<Request>) {
    const r = this.requests.find(x => x.id === id); if (!r) throw new Error('Not found.')
    Object.assign(r, data); r.updatedAt = new Date().toISOString(); this.persist(); return r
  }

  async getServiceLogs(requestId: string): Promise<ServiceLog[]> {
    return this.serviceLogs.filter(l => l.requestId === requestId)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
  }

  async createServiceLog(requestId: string, data: { note: string; partsUsed: string[] }): Promise<ServiceLog> {
    const log: ServiceLog = { id: 'sl' + uid(), requestId, note: data.note, partsUsed: data.partsUsed, createdAt: new Date().toISOString() }
    this.serviceLogs.push(log); this.persist(); return log
  }

  async getShop(): Promise<Shop> {
    const freshShops: Shop[] = load('shops', [])
    return { ...freshShops[0] }
  }

  async updateShop(data: Partial<Shop>) {
    const shop = this.shops[0]
    if (shop) { Object.assign(shop, data); this.persist() }
    return { ...shop }
  }

  async getProducts() { return [...this.products] }
  async createProduct(p: Omit<Product, 'id'>) { const prod = { ...p, id: uid() } as Product; this.products.push(prod); this.persist(); return prod }
  async updateProduct(id: string, p: Partial<Product>) { const prod = this.products.find(x => x.id === id); if (!prod) throw new Error('Not found.'); Object.assign(prod, p); this.persist(); return prod }
  async deleteProduct(id: string) { this.products = this.products.filter(x => x.id !== id); this.persist() }

  async getStatusHistory(requestId: string): Promise<StatusHistoryEntry[]> {
    return this.statusHistory
      .filter(e => e.requestId === requestId)
      .sort((a, b) => a.changedAt.localeCompare(b.changedAt))
  }

  async getCustomerHistory(customerId: string) {
    return this.requests.filter(r => r.customerId === customerId && this.canSee(r))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  }

  async getCustomerNote(customerId: string): Promise<CustomerNote | null> {
    return this.customerNotes.find(n => n.customerId === customerId) ?? null
  }

  async saveCustomerNote(customerId: string, note: string): Promise<CustomerNote> {
    const existing = this.customerNotes.find(n => n.customerId === customerId)
    const updated: CustomerNote = { customerId, note, updatedAt: new Date().toISOString() }
    if (existing) Object.assign(existing, updated)
    else this.customerNotes.push(updated)
    this.persist()
    return updated
  }

  async updateAccount(currentPassword: string, newPassword?: string, email?: string, phone?: string) {
    const token = localStorage.getItem('gp_token') || ''
    const userId = token.replace('mock-', '')
    const u = this.users.find(x => x.id === userId)
    if (!u || u.password !== currentPassword) throw new Error('Current password incorrect.')
    const nextEmail = email === undefined ? u.email : (email.trim().toLowerCase() || undefined)
    const nextPhone = phone === undefined ? u.phone : (phone.trim() || undefined)
    if (!nextEmail && !nextPhone) throw new Error('An account needs an email or a phone number.')
    u.email = nextEmail; u.phone = nextPhone
    if (newPassword) u.password = newPassword
    this.persist()
  }

  async getVersions(): Promise<{ frontend: string; backend: string }> {
    return { frontend: __APP_VERSION__, backend: 'local (mock)' }
  }

  async exportBackup() { return { shop: this.shops[0], requests: this.requests, products: this.products, customerNotes: this.customerNotes } }
  async importBackup(data: Record<string, unknown>) {
    if (data.shop) this.shops = [data.shop as Shop]
    if (data.requests) this.requests = data.requests as Request[]
    if (data.products) this.products = data.products as Product[]
    if (data.customerNotes) this.customerNotes = data.customerNotes as CustomerNote[]
    this.persist()
  }

  async getShopUsers(): Promise<ShopUser[]> {
    const byCustomer = new Map<string, { count: number; last: string }>()
    for (const r of this.requests) {
      const prev = byCustomer.get(r.customerId)
      const createdAt = r.createdAt ?? ''
      byCustomer.set(r.customerId, { count: (prev?.count ?? 0) + 1, last: prev && prev.last > createdAt ? prev.last : createdAt })
    }
    return this.users
      .filter(u => u.role === 'customer')
      .map(u => ({ id: u.id, name: u.name, email: u.email, phone: u.phone, role: u.role, requestCount: byCustomer.get(u.id)?.count ?? 0, lastRequestAt: byCustomer.get(u.id)?.last }))
  }

  async resetShopUserPassword(userId: string): Promise<{ tempPassword: string }> {
    const u = this.users.find(x => x.id === userId && x.role === 'customer')
    if (!u) throw new Error('User not found for this shop.')
    const tempPassword = Math.random().toString(36).slice(2, 12)
    u.password = tempPassword
    this.persist()
    return { tempPassword }
  }

  async deleteShopUser(userId: string): Promise<void> {
    const idx = this.users.findIndex(x => x.id === userId && x.role === 'customer')
    if (idx === -1) throw new Error('User not found for this shop.')
    this.users.splice(idx, 1)
    this.persist()
  }
}
