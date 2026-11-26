// Excel-friendly CSV export.
import type { Request } from '../types'
import type { ShopUser } from '../data/DataProvider'

type Cell = string | number | null | undefined

// Escape formula-starting cells to prevent execution.
const FORMULA_START = /^[=+\-@\t\r]/
const HARMLESS = /^(?:\+\d{7,15}|-?\d+(?:\.\d+)?)$/

function cell(v: Cell): string {
  if (v === null || v === undefined) return ''
  let s = String(v)
  if (FORMULA_START.test(s) && !HARMLESS.test(s)) s = "'" + s
  return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s
}

/** UTF-8 BOM and CRLF for Excel compatibility. */
export function toCsv(headers: string[], rows: Cell[][]): string {
  return '\uFEFF' + [headers, ...rows].map(r => r.map(cell).join(',')).join('\r\n') + '\r\n'
}

// Keep English headers for compatibility.
export function requestsToCsv(requests: Request[]): string {
  return toCsv(
    ['id', 'createdAt', 'updatedAt', 'status', 'type', 'customerName', 'customerPhone', 'consoleModel',
      'consoleType', 'consoleStorageGb', 'games', 'storageFreeGb', 'issueDescription', 'workDoneNote', 'notes', 'customerNote'],
    requests.map(r => [r.id, r.createdAt, r.updatedAt, r.status, r.type, r.customerName, r.customerPhone, r.consoleModel,
      r.consoleType, r.consoleStorageGb, (r.games ?? []).join('; '), r.storageFree, r.issueDescription, r.workDoneNote, r.notes, r.customerNote]),
  )
}

export function customersToCsv(users: ShopUser[]): string {
  return toCsv(
    ['id', 'name', 'email', 'phone', 'requests', 'lastRequestAt'],
    users.map(u => [u.id, u.name, u.email, u.phone, u.requestCount, u.lastRequestAt]),
  )
}

export function downloadCsv(filename: string, csv: string): void {
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
