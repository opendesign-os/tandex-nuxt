const SCOPES = 'openid profile email roles offline_access urn:logto:scope:organizations'
const CONFIG_URL = '/auth/config'
const CALLBACK_PATH = '/auth/callback'

const LOGIN_STATE_PREFIX = 'mb.logto.login.'

interface PlatformConfig {
  appId: string
  issuer?: string
  resource?: string
}

let configCache: PlatformConfig | null = null

const issuer = (config: { issuer?: string }) => (config.issuer || `${location.origin}/oidc`).trim().replace(/\/+$/, '')

async function getPlatformConfig() {
  if (configCache) return configCache
  const response = await fetch(new URL(CONFIG_URL, location.origin), { credentials: 'omit' })
  if (!response.ok) throw new Error(`auth config fetch failed: ${response.status}`)
  const config = (await response.json()) as PlatformConfig
  if (!config?.appId) throw new Error('auth config: missing appId')
  configCache = config
  return config
}

const base64url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')

const randomString = (length: number) => base64url(crypto.getRandomValues(new Uint8Array(length)))

const sha256 = async (input: string) => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input)))

const currentReturnUrl = () => `${location.pathname}${location.search}${location.hash}` || '/'

export function pruneStaleLoginState() {
  const now = Date.now()
  for (let index = localStorage.length - 1; index >= 0; index--) {
    const key = localStorage.key(index)
    if (!key?.startsWith(LOGIN_STATE_PREFIX)) continue
    let stale = true
    try {
      const { ts } = JSON.parse(localStorage.getItem(key) || '{}') as { ts?: number }
      stale = typeof ts !== 'number' || now - ts > 600_000
    } catch {}
    if (stale) localStorage.removeItem(key)
  }
}

export async function beginLogin() {
  pruneStaleLoginState()
  const config = await getPlatformConfig()
  const verifier = randomString(48)
  const challenge = base64url(await sha256(verifier))
  const state = randomString(24)
  const nonce = randomString(24)
  localStorage.setItem(`${LOGIN_STATE_PREFIX}${state}`, JSON.stringify({ verifier, nonce, returnUrl: currentReturnUrl(), ts: Date.now() }))
  const url = new URL(`${issuer(config)}/auth`)
  url.search = new URLSearchParams({
    client_id: config.appId,
    redirect_uri: new URL(CALLBACK_PATH, location.origin).toString(),
    response_type: 'code',
    scope: SCOPES,
    state,
    nonce,
    code_challenge: challenge,
    code_challenge_method: 'S256',
    prompt: 'consent',
    ...(config.resource ? { resource: config.resource } : {}),
  }).toString()
  location.href = url.toString()
}

let refreshInFlight: Promise<boolean> | null = null

export const hasRefreshToken = () => !!localStorage.getItem('refresh_token')

export function refreshSession() {
  const refreshToken = localStorage.getItem('refresh_token')
  if (!refreshToken) return Promise.resolve(false)
  refreshInFlight ??= (async () => {
    try {
      const config = await getPlatformConfig()
      const response = await fetch(`${issuer(config)}/token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: refreshToken, client_id: config.appId, ...(config.resource ? { resource: config.resource } : {}) }),
      })
      if (!response.ok) {
        await response.body?.cancel().catch(() => undefined)
        localStorage.removeItem('refresh_token')
        return false
      }
      const tokens = (await response.json()) as { access_token?: string; id_token?: string; expires_in?: number; refresh_token?: string }
      if (!tokens.access_token) return false
      localStorage.setItem('token', tokens.access_token)
      localStorage.setItem('access_token', tokens.access_token)
      if (tokens.id_token) localStorage.setItem('id_token', tokens.id_token)
      if (tokens.expires_in) localStorage.setItem('expires_at', String(Date.now() + tokens.expires_in * 1000))
      if (tokens.refresh_token) localStorage.setItem('refresh_token', tokens.refresh_token)
      window.dispatchEvent(new CustomEvent('token-changed', { detail: { token: tokens.access_token } }))
      return true
    } catch {
      return false
    } finally {
      refreshInFlight = null
    }
  })()
  return refreshInFlight
}
