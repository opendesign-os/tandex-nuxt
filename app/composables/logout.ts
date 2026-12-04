import {
  AUTH_REDIRECT_URL_KEY,
  AUTH_STORAGE_KEYS,
  TENANT_STORAGE_KEYS,
  clearAllCookies,
  clearRedirectState,
  clearStorageKeys,
  clearSupportStash,
  clearTenantCookies,
  decode,
  getCurrentToken,
} from '~/utils'

export function useLogout() {
  const origin = location.origin
  const postLogoutRedirect = `${origin}/`

  function handleLogout() {
    clearRedirectState()
    const clientId = decode(getCurrentToken())?.client_id
    clearSupportStash()
    clearStorageKeys(AUTH_STORAGE_KEYS, localStorage)
    clearStorageKeys(TENANT_STORAGE_KEYS, localStorage)
    clearStorageKeys([AUTH_REDIRECT_URL_KEY], sessionStorage)
    clearTenantCookies()
    clearAllCookies()
    location.href =
      typeof clientId === 'string' && clientId
        ? `${origin}/oidc/session/end?client_id=${encodeURIComponent(clientId)}&post_logout_redirect_uri=${encodeURIComponent(postLogoutRedirect)}`
        : postLogoutRedirect
  }

  return { handleLogout }
}
