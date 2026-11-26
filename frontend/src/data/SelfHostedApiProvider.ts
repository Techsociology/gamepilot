import i18n from 'i18next'
import type { DataProvider, AccountResult, AuthResult, RegisterOptions, ShopUser } from './DataProvider'
import type { StatusHistoryEntry } from '../types'
import type { Shop, Request, Product, RequestStatus, ServiceLog, CustomerNote } from '../types'

class ApiError extends Error {
  constructor(message: string, public status: number, public code?: string) {
    super(message)
    this.name = 'ApiError'
  }
}

// Handle 401 responses from authenticated requests.
let unauthorizedHandler: (() => void) | null = null
export function setUnauthorizedHandler(fn: (() => void) | null) { unauthorizedHandler = fn }

const CREDENTIAL_PATHS = /^\/auth\/(login|register|setup)/

export class SelfHostedApiProvider implements DataProvider {
  private base = (import.meta.env.VITE_API_BASE_URL as string) || 'http://localhost:4000/api'
  private token() { return localStorage.getItem('gp_token') || '' }
  private h(): Record<string, string> {
    const t = this.token()
    return { 'Content-Type': 'application/json', ...(t ? { Authorization: 'Bearer ' + t } : {}) }
  }
  private async req(path: string, method = 'GET', body?: unknown) {
    const hadToken = !!this.token()
    let res: Response
    try {
      res = await fetch(this.base + path, { method, headers: this.h(), body: body ? JSON.stringify(body) : undefined })
    } catch {
      throw new ApiError(i18n.t('errors.network', 'Cannot reach the server. Check your connection.'), 0, 'network')
    }
    if (res.ok) return res.json()

    let message = res.statusText
    let code: string | undefined
    const text = await res.text()
    try {
      const j = JSON.parse(text)
      if (typeof j?.error === 'string') message = j.error
      if (typeof j?.code === 'string') code = j.code
    } catch { if (text) message = text }
    if (code) message = i18n.t('errors.' + code, { defaultValue: message })

    if (res.status === 401 && hadToken && !CREDENTIAL_PATHS.test(path)) unauthorizedHandler?.()
    throw new ApiError(message, res.status, code)
  }

  async login(identifier: string, password: string): Promise<AuthResult> { return this.req('/auth/login', 'POST', { identifier, password }) }
  async register(opts: RegisterOptions): Promise<AuthResult> { return this.req('/auth/register', 'POST', opts) }
  async getRequests() { return this.req('/requests') }
  async getRequest(id: string) { return this.req('/requests/' + id) }
  async createRequest(d: Partial<Request>) { return this.req('/requests', 'POST', d) }
  async updateRequestStatus(id: string, status: RequestStatus, note?: string) { return this.req('/requests/' + id + '/status', 'PATCH', { status, ...(note ? { note } : {}) }) }
  async updateRequest(id: string, d: Partial<Request>) { return this.req('/requests/' + id, 'PATCH', d) }
  async getServiceLogs(requestId: string): Promise<ServiceLog[]> { return this.req('/requests/' + requestId + '/service-logs') }
  async createServiceLog(requestId: string, data: { note: string; partsUsed: string[] }): Promise<ServiceLog> { return this.req('/requests/' + requestId + '/service-logs', 'POST', data) }
  async getShop() { return this.req('/shop') }
  async updateShop(d: Partial<Shop>) { return this.req('/shop', 'PATCH', d) }
  async getProducts() { return this.req('/products') }
  async createProduct(p: Omit<Product, 'id'>) { return this.req('/products', 'POST', p) }
  async updateProduct(id: string, p: Partial<Product>) { return this.req('/products/' + id, 'PATCH', p) }
  async deleteProduct(id: string) { await this.req('/products/' + id, 'DELETE') }
  async getStatusHistory(requestId: string): Promise<StatusHistoryEntry[]> { return this.req('/requests/' + requestId + '/status-history') }
  async getCustomerHistory(customerId: string) { return this.req('/customers/' + customerId + '/history') }
  async getCustomerNote(customerId: string): Promise<CustomerNote | null> {
    try { return await this.req('/customers/' + customerId + '/note') } catch { return null }
  }
  async saveCustomerNote(customerId: string, note: string): Promise<CustomerNote> {
    return this.req('/customers/' + customerId + '/note', 'PUT', { note })
  }
  async getSetupStatus(): Promise<{ needsSetup: boolean }> { return this.req('/auth/setup-status') }
  async setup(opts: { name: string; email?: string; phone?: string; password: string; shopName: string }) { return this.req('/auth/setup', 'POST', opts) }
  async updateAccount(currentPassword: string, newPassword?: string, email?: string, phone?: string) { return (this.req('/auth/account', 'PATCH', { currentPassword, newPassword, email, phone })) as Promise<AccountResult> }
  async getVersions(): Promise<{ frontend: string; backend: string }> {
    try {
      const res = await this.req('/version')
      return { frontend: __APP_VERSION__, backend: (res as { version?: string }).version ?? 'unknown' }
    } catch {
      return { frontend: __APP_VERSION__, backend: 'unreachable' }
    }
  }
  async exportBackup() { return this.req('/backup/export') }
  async importBackup(data: Record<string, unknown>) { await this.req('/backup/import', 'POST', data) }
  async getShopUsers() { const res = await this.req('/shop/users'); return (res as { users: ShopUser[] }).users }
  async resetShopUserPassword(userId: string) { return this.req('/shop/users/' + userId + '/reset-password', 'POST') }
  async deleteShopUser(userId: string) { await this.req('/shop/users/' + userId, 'DELETE') }
}
