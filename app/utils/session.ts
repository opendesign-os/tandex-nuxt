import { decode } from './identity'
import { refreshSession } from './logto'
import { AUTH_LOGOUT_IN_PROGRESS_KEY, SUPPORT_ORIGIN_MSPBOTS_TOKEN_KEY, SUPPORT_ORIGIN_REFRESH_TOKEN_KEY, SUPPORT_ORIGIN_TOKEN_KEY, SUPPORT_SESSION_KEY } from './storage'
import { SUPPORT_ENDED_NOTICE_KEY } from './support'

const REFRESH_SKEW = 60_000

const set = (key: string, value: string | null | undefined) => {
  if (value) localStorage.setItem(key, value)
}

export function installDevSession(token: string) {
  const payload = decode(token) ?? {}
  if (localStorage.getItem('token') !== token) {
    localStorage.setItem('token', token)
    localStorage.setItem('id_token', token)
    set('tenantId', typeof payload.tenantId === 'string' ? payload.tenantId : undefined)
    window.dispatchEvent(new CustomEvent('token-changed', { detail: { token } }))
  }
  return payload
}

export const isLoggingOut = () => sessionStorage.getItem(AUTH_LOGOUT_IN_PROGRESS_KEY) === '1'

interface Handoff {
  token: string
  mspbots_token?: string
  tenantId: string
  host: string
  access_token?: string
  id_token?: string
  token_type?: string
  expires_at?: string
}

function decodeHandoff(value: string): Handoff | null {
  try {
    const parsed = JSON.parse(decodeURIComponent(atob(value))) as Partial<Handoff> | null
    if (!parsed || typeof parsed !== 'object') return null
    if (typeof parsed.token !== 'string' || !parsed.token.trim()) return null
    if (typeof parsed.tenantId !== 'string' || !parsed.tenantId.trim()) return null
    if (typeof parsed.host !== 'string' || !parsed.host.trim()) return null
    return parsed as Handoff
  } catch {
    return null
  }
}

function persist(payload: Handoff) {
  set('token', payload.token)
  set('tenantId', payload.tenantId)
  set('host', payload.host)
  set('mspbots_token', payload.mspbots_token)
  set('access_token', payload.access_token)
  set('id_token', payload.id_token)
  set('token_type', payload.token_type)
  set('expires_at', payload.expires_at)
}

const params = ['token', 'tenantId', 'host', 'mspbots_token', 'access_token', 'id_token', 'token_type', 'expires_at'] as const

function parseUrl() {
  const url = new URL(location.href)
  const handoff = url.searchParams.get('auth_handoff')?.trim()
  if (handoff) {
    const payload = decodeHandoff(handoff)
    if (payload) {
      persist(payload)
      url.searchParams.delete('auth_handoff')
      history.replaceState(history.state, '', url.toString())
      return payload.token
    }
  }
  const token = url.searchParams.get('token')?.trim()
  if (!token) return undefined
  const read = (name: (typeof params)[number]) => url.searchParams.get(name)?.trim() || undefined
  persist({ token, tenantId: read('tenantId') ?? '', host: read('host') ?? '', mspbots_token: read('mspbots_token'), access_token: read('access_token'), id_token: read('id_token'), token_type: read('token_type'), expires_at: read('expires_at') })
  for (const name of params) url.searchParams.delete(name)
  history.replaceState(history.state, '', url.toString())
  return token
}

function expired(token: string) {
  const exp = decode(token)?.exp
  return typeof exp === 'number' && Date.now() >= exp * 1000
}

export function hasCredentials() {
  const token = localStorage.getItem('token')
  return Boolean(token?.trim() && !expired(token))
}

export function readToken() {
  return parseUrl() || localStorage.getItem('token')?.trim() || undefined
}

export function clear() {
  for (const key of ['token', 'access_token', 'id_token', 'refresh_token', 'expires_at', 'token-info']) localStorage.removeItem(key)
}

export const inSupportSession = () => !!localStorage.getItem(SUPPORT_ORIGIN_TOKEN_KEY)

export function restoreExpiredSupportSession() {
  const origin = localStorage.getItem(SUPPORT_ORIGIN_TOKEN_KEY)
  if (!origin) return false
  const current = localStorage.getItem('token')
  if (current && !expired(current)) return false
  localStorage.setItem('token', origin)
  localStorage.setItem('access_token', origin)
  const refresh = localStorage.getItem(SUPPORT_ORIGIN_REFRESH_TOKEN_KEY)
  if (refresh) localStorage.setItem('refresh_token', refresh)
  else localStorage.removeItem('refresh_token')
  const bi = localStorage.getItem(SUPPORT_ORIGIN_MSPBOTS_TOKEN_KEY)
  if (bi) localStorage.setItem('mspbots_token', bi)
  else localStorage.removeItem('mspbots_token')
  for (const key of [SUPPORT_ORIGIN_TOKEN_KEY, SUPPORT_ORIGIN_REFRESH_TOKEN_KEY, SUPPORT_ORIGIN_MSPBOTS_TOKEN_KEY, SUPPORT_SESSION_KEY]) localStorage.removeItem(key)
  sessionStorage.setItem(SUPPORT_ENDED_NOTICE_KEY, '1')
  window.dispatchEvent(new CustomEvent('token-changed', { detail: { token: origin } }))
  return true
}

export async function ensureFreshToken() {
  if (inSupportSession()) return
  const token = localStorage.getItem('token')
  if (!token || !localStorage.getItem('refresh_token')) return
  const exp = decode(token)?.exp
  if (typeof exp === 'number' && Date.now() >= exp * 1000 - REFRESH_SKEW) await refreshSession()
}

export function verify(token: string) {
  return expired(token) ? null : decode(token)
}
