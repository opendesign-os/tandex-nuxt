import type { StoredSupportSession } from './support'
import { decode } from './identity'
import { isImpersonationPayload } from './support'

export const SUPPORT_ORIGIN_TOKEN_KEY = 'supportOriginToken'
export const SUPPORT_ORIGIN_REFRESH_TOKEN_KEY = 'supportOriginRefreshToken'
export const SUPPORT_ORIGIN_MSPBOTS_TOKEN_KEY = 'supportOriginMspbotsToken'
export const SUPPORT_SESSION_KEY = 'supportSession'
const LEGACY_ORIGIN_TOKEN_KEY = 'loginAsOriginToken'

export const getCurrentToken = () => localStorage.getItem('token') || localStorage.getItem('access_token') || ''

export const getOriginToken = () => localStorage.getItem(SUPPORT_ORIGIN_TOKEN_KEY) || ''

export const getOriginRefreshToken = () => localStorage.getItem(SUPPORT_ORIGIN_REFRESH_TOKEN_KEY) || ''

export function setOriginTokens(accessToken: string, refreshToken?: string) {
  localStorage.setItem(SUPPORT_ORIGIN_TOKEN_KEY, accessToken)
  if (refreshToken) localStorage.setItem(SUPPORT_ORIGIN_REFRESH_TOKEN_KEY, refreshToken)
}

export function stashOriginCredentials() {
  if (getOriginToken()) return false
  const token = getCurrentToken()
  const decoded = decode(token)
  if (!decoded || isImpersonationPayload(decoded)) return false
  localStorage.setItem(SUPPORT_ORIGIN_TOKEN_KEY, token)
  const refresh = localStorage.getItem('refresh_token')
  if (refresh) localStorage.setItem(SUPPORT_ORIGIN_REFRESH_TOKEN_KEY, refresh)
  const bi = localStorage.getItem('mspbots_token')
  if (bi) localStorage.setItem(SUPPORT_ORIGIN_MSPBOTS_TOKEN_KEY, bi)
  return true
}

const expireAtOf = (token: string) => {
  const exp = decode(token)?.exp
  return typeof exp === 'number' ? exp * 1000 : Date.now() + 3_600_000
}

export function restoreOriginCredentials() {
  const origin = getOriginToken()
  if (origin) {
    localStorage.setItem('token', origin)
    localStorage.setItem('access_token', origin)
    localStorage.setItem('token-info', JSON.stringify({ token: origin, expireAt: expireAtOf(origin) }))
    const refresh = getOriginRefreshToken()
    if (refresh) localStorage.setItem('refresh_token', refresh)
    else localStorage.removeItem('refresh_token')
    const bi = localStorage.getItem(SUPPORT_ORIGIN_MSPBOTS_TOKEN_KEY)
    if (bi) localStorage.setItem('mspbots_token', bi)
    else localStorage.removeItem('mspbots_token')
  }
  clearSupportStash()
  return origin
}

export function clearSupportStash() {
  for (const key of [SUPPORT_ORIGIN_TOKEN_KEY, SUPPORT_ORIGIN_REFRESH_TOKEN_KEY, SUPPORT_ORIGIN_MSPBOTS_TOKEN_KEY, SUPPORT_SESSION_KEY, LEGACY_ORIGIN_TOKEN_KEY, 'impersonation-target', 'original_mspbots_token']) {
    localStorage.removeItem(key)
  }
}

export function applySupportToken(token: string) {
  localStorage.setItem('token', token)
  localStorage.setItem('access_token', token)
  localStorage.removeItem('refresh_token')
  localStorage.setItem('token-info', JSON.stringify({ token, expireAt: expireAtOf(token) }))
}

export function readStoredSession(): StoredSupportSession | null {
  try {
    const parsed = JSON.parse(localStorage.getItem(SUPPORT_SESSION_KEY) ?? 'null') as StoredSupportSession | null
    return parsed && typeof parsed === 'object' && parsed.id ? parsed : null
  } catch {
    return null
  }
}

export function writeStoredSession(session: StoredSupportSession) {
  localStorage.setItem(SUPPORT_SESSION_KEY, JSON.stringify(session))
}

export function getAuthHeaders(tokenOverride?: string) {
  const token = tokenOverride || getCurrentToken()
  const headers: Record<string, string> = { 'x-host': location.host, 'x-hostname': location.hostname }
  if (token) headers.Authorization = token.startsWith('Bearer') ? token : `Bearer ${token}`
  return headers
}

export const AUTH_LOGOUT_IN_PROGRESS_KEY = '__mspbots_logout_in_progress__'
export const AUTH_REDIRECT_URL_KEY = '__mspbots_redirect_url__'
export const AUTH_STORAGE_KEYS = ['token', 'access_token', 'id_token', 'refresh_token', 'expires_at', 'token-info', 'mspbots_token', 'token_type']
export const TENANT_STORAGE_KEYS = [
  'tenantId',
  'host',
  'originalTenantId',
  'originalTenant',
  'originalUserId',
  LEGACY_ORIGIN_TOKEN_KEY,
  SUPPORT_ORIGIN_TOKEN_KEY,
  SUPPORT_ORIGIN_REFRESH_TOKEN_KEY,
  SUPPORT_ORIGIN_MSPBOTS_TOKEN_KEY,
  SUPPORT_SESSION_KEY,
  'impersonation-target',
  'original_mspbots_token',
  'mspbots_auth_redirect',
]

export function clearAllCookies() {
  for (const cookie of document.cookie.split(';')) {
    const index = cookie.indexOf('=')
    const name = index > -1 ? cookie.slice(0, index).trim() : cookie.trim()
    document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;`
    document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; domain=${location.hostname};`
  }
}

export function clearStorageKeys(keys: string[], storage: Storage) {
  for (const key of keys) {
    try {
      storage.removeItem(key)
    } catch {}
  }
}

function clearCookie(name: string) {
  const domains = [...new Set(['', location.hostname, `.${location.hostname}`, '.mspbots.ai'])]
  for (const domain of domains) {
    for (const path of ['/', '/apps', '/apps/mb-platform-user']) {
      document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=${path};${domain ? ` domain=${domain};` : ''}`
    }
  }
}

export function clearTenantCookies() {
  clearCookie('X_Tenant_ID')
  clearCookie('Host')
}

export function clearRedirectState() {
  try {
    sessionStorage.removeItem(AUTH_REDIRECT_URL_KEY)
  } catch {}
}
