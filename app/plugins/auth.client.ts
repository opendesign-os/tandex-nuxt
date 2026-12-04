import { beginLogin, clear, hasCredentials, hasRefreshToken, installDevSession, isLoggingOut, pruneStaleLoginState, readToken, refreshSession, restoreExpiredSupportSession, verify } from '~/utils'

function toLogin() {
  if (isLoggingOut()) return
  if (restoreExpiredSupportSession()) return location.reload()
  void beginLogin()
}

function watchSession() {
  pruneStaleLoginState()
  window.addEventListener('auth-expired', () => {
    if (!hasCredentials()) toLogin()
  })
  const wake = () => {
    if (document.visibilityState === 'hidden' || hasCredentials()) return
    if (!hasRefreshToken()) return toLogin()
    void refreshSession().then((renewed) => {
      if (!renewed && !hasCredentials()) toLogin()
    })
  }
  window.addEventListener('focus', wake)
  document.addEventListener('visibilitychange', wake)
  const keys = new Set(['token', 'access_token', 'refresh_token', 'expires_at'])
  window.addEventListener('storage', (event) => {
    if (event.key && !keys.has(event.key)) return
    if (!hasCredentials() && !hasRefreshToken()) toLogin()
  })
}

export default defineNuxtPlugin(async () => {
  const { devToken } = useRuntimeConfig().public
  if (!isLoggingOut()) {
    restoreExpiredSupportSession()
    let token = readToken()
    let payload = token ? verify(token) : null
    if (!payload && hasRefreshToken() && (await refreshSession())) {
      token = readToken()
      payload = token ? verify(token) : null
    }
    if (!payload) {
      clear()
      if (!import.meta.dev) {
        void beginLogin()
        return new Promise<void>(() => undefined)
      }
      if (devToken) installDevSession(devToken)
    }
  }
  if (!import.meta.dev) watchSession()
})
