import { decodeJwt } from 'jose'

export function decode(token?: string | null): Record<string, unknown> | null {
  if (!token) return null
  try {
    return decodeJwt(token.replace(/^Bearer\s+/i, ''))
  } catch {
    return null
  }
}

export function pickString(payload: Record<string, unknown> | null | undefined, keys: string[]) {
  if (!payload) return undefined
  for (const key of keys) {
    const value = payload[key]
    if (typeof value === 'string' && value) return value
  }
  return undefined
}

export function getTenantName(payload: unknown): string {
  if (!payload || typeof payload !== 'object') return ''
  const record = payload as Record<string, unknown>
  for (const key of ['tenantName', 'tenant_name', 'tenantDisplayName', 'tenant']) {
    const value = record[key]
    if (typeof value === 'string') return value
  }
  const tenant = record.tenant as { name?: unknown } | undefined
  return tenant && typeof tenant === 'object' && typeof tenant.name === 'string' ? tenant.name : ''
}

export function getStoredTenantName() {
  return getTenantName(decode(localStorage.getItem('token') || localStorage.getItem('access_token'))) || getTenantName(decode(localStorage.getItem('id_token')))
}
