import type { User, Shop, Request, Product, RequestStatus, ServiceLog, CustomerNote, StatusHistoryEntry } from '../types'

export interface AuthResult { user: User; token: string }

export interface RegisterOptions {
  name: string
  password: string
  email?: string
  phone?: string
}

export interface AccountResult { user?: User; token?: string }

export interface DataProvider {
  login(identifier: string, password: string): Promise<AuthResult>
  register(opts: RegisterOptions): Promise<AuthResult>
  getRequests(): Promise<Request[]>
  getRequest(id: string): Promise<Request | null>
  createRequest(data: Partial<Request>): Promise<Request>
  updateRequestStatus(id: string, status: RequestStatus, note?: string): Promise<Request>
  updateRequest(id: string, data: Partial<Request>): Promise<Request>
  getServiceLogs(requestId: string): Promise<ServiceLog[]>
  createServiceLog(requestId: string, data: { note: string; partsUsed: string[] }): Promise<ServiceLog>
  getShop(): Promise<Shop>
  updateShop(data: Partial<Shop>): Promise<Shop>
  getProducts(): Promise<Product[]>
  createProduct(p: Omit<Product,'id'>): Promise<Product>
  updateProduct(id: string, p: Partial<Product>): Promise<Product>
  deleteProduct(id: string): Promise<void>
  getStatusHistory(requestId: string): Promise<StatusHistoryEntry[]>
  getCustomerHistory(customerId: string): Promise<Request[]>
  getCustomerNote(customerId: string): Promise<CustomerNote | null>
  saveCustomerNote(customerId: string, note: string): Promise<CustomerNote>
  getSetupStatus(): Promise<{ needsSetup: boolean }>
  setup(opts: { name: string; email?: string; phone?: string; password: string; shopName: string }): Promise<AuthResult>
  updateAccount(currentPassword: string, newPassword?: string, email?: string, phone?: string): Promise<AccountResult | void>
  getVersions(): Promise<{ frontend: string; backend: string }>
  exportBackup(): Promise<Record<string,unknown>>
  importBackup(data: Record<string,unknown>): Promise<void>
  getShopUsers(): Promise<ShopUser[]>
  resetShopUserPassword(userId: string): Promise<{ tempPassword: string }>
  deleteShopUser(userId: string): Promise<void>
}

export interface ShopUser {
  id: string
  name: string
  email?: string
  phone?: string
  role: 'customer' | 'shop_owner'
  requestCount: number
  lastRequestAt?: string
}
