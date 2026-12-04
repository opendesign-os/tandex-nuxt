import type { EnterParams, PaginatedState, RoleItem, StoredSupportSession, SupportKind, SupportSessionView, TenantItem, UserItem } from '~/utils'
import { useEventListener } from '@vueuse/core'
import { computed, reactive, ref, shallowRef, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import {
  EXPIRY_WARNING_MS,
  SUPPORT_ENDED_NOTICE_KEY,
  SUPPORT_SESSION_KEY,
  allowedKinds,
  applySupportToken,
  decode,
  describeEnterError,
  enterBody,
  enterButtonLabel,
  getAuthHeaders,
  getCurrentToken,
  getOriginRefreshToken,
  getOriginToken,
  initPagination,
  pickRecentTenants,
  pickString,
  readStoredSession,
  restoreOriginCredentials,
  rolesOf,
  setOriginTokens,
  stashOriginCredentials,
  tokenExpiresAt,
  tokenExpiring,
  writeStoredSession,
} from '~/utils'
import { useTokenChanged } from './token'

export interface SupportNoticeData {
  message: string
  action?: { label: string; onClick: () => void }
}

const base = '/apps/mb-platform-setting'
const PAGE_SIZE = 500

class OriginExpiredError extends Error {}

async function refreshOriginToken(refreshToken: string) {
  try {
    const origin = location.origin
    const configResponse = await fetch(`${origin}/auth/config`, { credentials: 'omit' })
    if (!configResponse.ok) return null
    const config = (await configResponse.json()) as { appId?: string; issuer?: string; resource?: string }
    if (!config.appId) return null
    const issuer = (config.issuer || `${origin}/oidc`).replace(/\/+$/, '')
    const body = new URLSearchParams({ grant_type: 'refresh_token', refresh_token: refreshToken, client_id: config.appId })
    if (config.resource) body.set('resource', config.resource)
    const response = await fetch(`${issuer}/token`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: body.toString() })
    if (!response.ok) return null
    const tokens = (await response.json()) as { access_token?: string; refresh_token?: string }
    return tokens.access_token ? { accessToken: tokens.access_token, refreshToken: tokens.refresh_token } : null
  } catch {
    return null
  }
}

async function swapBiToken(token: string) {
  try {
    const response = await fetch(`${location.origin}/auth/bi-token`, { headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(8000) })
    const json = response.ok ? ((await response.json()) as { token?: string } | null) : null
    if (json?.token) localStorage.setItem('mspbots_token', json.token)
    else localStorage.removeItem('mspbots_token')
  } catch {
    localStorage.removeItem('mspbots_token')
  }
}

export function useSupportAccess() {
  const { t } = useI18n()

  const session = shallowRef<StoredSupportSession | null>(null)
  const originRoles = shallowRef<string[]>([])
  const realIdentity = shallowRef<{ name: string; email: string } | null>(null)
  const originExpired = ref(false)
  const remainingMs = ref<number | null>(null)
  const notice = shallowRef<SupportNoticeData | null>(null)
  let warned = false
  let exiting = false

  const kinds = computed(() => allowedKinds(originRoles.value))
  const canSwitch = computed(() => kinds.value.length > 0)

  const open = ref(false)
  const error = ref('')
  const busy = ref(false)
  const tenants = shallowRef<TenantItem[]>([])
  const tenantsLoading = ref(false)
  const selectedTenant = shallowRef<TenantItem | null>(null)
  const recentIds = shallowRef<{ id: string }[]>([])
  const recentTenants = computed(() => pickRecentTenants({ recent: recentIds.value, tenants: tenants.value, exclude: session.value?.tenantId }))
  const kind = ref<SupportKind>('tenant')
  const roles = shallowRef<RoleItem[]>([])
  const rolesLoading = ref(false)
  const selectedRole = ref<string | null>(null)
  const roleFilter = shallowRef<string[]>([])
  const availableRoles = shallowRef<string[]>([])
  const selectedUser = shallowRef<UserItem | null>(null)
  const userState = shallowRef<PaginatedState<UserItem>>(initPagination())
  const userSearch = ref('')
  let usersByTenant: Record<string, UserItem[]> = {}

  function sync() {
    const origin = getOriginToken()
    const stored = readStoredSession()
    const active = !!origin && !!stored
    session.value = active ? stored : null
    const payload = decode(origin || getCurrentToken())
    originRoles.value = rolesOf(payload)
    if (active) {
      const idToken = decode(localStorage.getItem('id_token'))
      realIdentity.value = {
        name: pickString(idToken, ['name', 'given_name', 'username']) || pickString(payload, ['displayName', 'name', 'username']) || t('shell.you'),
        email: pickString(idToken, ['email', 'preferred_username']) || pickString(payload, ['email', 'preferred_username']) || '',
      }
    } else {
      realIdentity.value = null
      originExpired.value = false
    }
  }

  useTokenChanged(sync)

  if (sessionStorage.getItem(SUPPORT_ENDED_NOTICE_KEY)) {
    sessionStorage.removeItem(SUPPORT_ENDED_NOTICE_KEY)
    notice.value = { message: t('support.ended') }
  }

  useEventListener(window, 'storage', (event) => {
    if (event.key === SUPPORT_SESSION_KEY && event.oldValue !== event.newValue) location.reload()
  })

  async function platformFetch(path: string, init?: RequestInit) {
    let token = getOriginToken() || getCurrentToken()
    if (getOriginToken() && tokenExpiring(token)) {
      const refresh = getOriginRefreshToken()
      const renewed = refresh ? await refreshOriginToken(refresh) : null
      if (!renewed) {
        originExpired.value = true
        throw new OriginExpiredError(t('support.expired'))
      }
      setOriginTokens(renewed.accessToken, renewed.refreshToken)
      token = renewed.accessToken
    }
    return fetch(`${base}${path}`, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...getAuthHeaders(token), ...(init?.headers as Record<string, string> | undefined) },
      credentials: 'include',
    })
  }

  async function fetchArray<T>(path: string): Promise<T[]> {
    const response = await platformFetch(path)
    const json = (await response.json().catch(() => null)) as { data?: unknown } | null
    const data = json?.data ?? json
    return Array.isArray(data) ? (data as T[]) : []
  }

  function guard(failure: unknown) {
    if (failure instanceof OriginExpiredError) error.value = t('support.expired')
  }

  async function loadTenants() {
    tenantsLoading.value = true
    try {
      const list = await fetchArray<TenantItem>('/api/directory/tenants')
      const items = list.map((tenant) => ({
        id: tenant.id,
        name: tenant.name,
        microsoftTenantId: tenant.microsoftTenantId,
        createdAt: tenant.createdAt,
        userCount: typeof tenant.userCount === 'number' ? tenant.userCount : undefined,
      }))
      tenants.value = items
      return items
    } catch (failure) {
      guard(failure)
      tenants.value = []
      return []
    } finally {
      tenantsLoading.value = false
    }
  }

  async function loadRecent() {
    try {
      recentIds.value = await fetchArray<{ id: string }>('/api/support/recent-tenants')
    } catch (failure) {
      guard(failure)
      recentIds.value = []
    }
  }

  async function loadRoles() {
    rolesLoading.value = true
    try {
      roles.value = await fetchArray<RoleItem>('/api/support/roles')
    } catch (failure) {
      guard(failure)
      roles.value = []
    } finally {
      rolesLoading.value = false
    }
  }

  async function fetchUsers({ tenantId, page, search }: { tenantId: string; page: number; search: string }) {
    userState.value = { ...userState.value, loading: true }
    try {
      if (!usersByTenant[tenantId]) {
        const list = await fetchArray<{ id: string; username?: string | null; email?: string | null; displayName?: string | null; roles?: string[] | null }>(
          `/api/directory/scoped-users?tenantId=${encodeURIComponent(tenantId)}`,
        )
        usersByTenant[tenantId] = list.map((user) => ({
          id: user.id,
          username: user.username ?? undefined,
          email: user.email ?? undefined,
          displayName: user.displayName || user.email || user.id,
          roles: Array.isArray(user.roles) ? user.roles : [],
        }))
      }
      const users = usersByTenant[tenantId]
      availableRoles.value = [...new Set(users.flatMap((user) => user.roles))].sort()
      const filter = roleFilter.value
      const source = filter.length ? users.filter((user) => user.roles.some((role) => filter.includes(role))) : users
      const query = search.trim().toLowerCase()
      const matched = query ? source.filter((user) => [user.displayName, user.email ?? '', ...user.roles].some((value) => value.toLowerCase().includes(query))) : source
      const start = (page - 1) * PAGE_SIZE
      userState.value = { items: matched.slice(start, start + PAGE_SIZE), total: matched.length, page, pageSize: PAGE_SIZE, loading: false, search }
    } catch (failure) {
      guard(failure)
      userState.value = { ...userState.value, loading: false }
    }
  }

  watch(open, (value) => {
    if (!value) return
    error.value = ''
    selectedUser.value = null
    selectedRole.value = null
    userSearch.value = ''
    roleFilter.value = []
    availableRoles.value = []
    userState.value = initPagination()
    usersByTenant = {}
    kind.value = kinds.value.includes('tenant') ? 'tenant' : (kinds.value[0] ?? 'tenant')
    selectedTenant.value = null
    recentIds.value = []
    void loadRecent()
    void loadRoles()
    void loadTenants().then((list) => {
      const current = session.value?.tenantId
      const match = current ? list.find((tenant) => tenant.id === current) : undefined
      if (match) selectedTenant.value = match
    })
  })

  watch(selectedTenant, (tenant) => {
    if (!tenant) {
      userState.value = initPagination()
      return
    }
    selectedUser.value = null
    userSearch.value = ''
    roleFilter.value = []
    availableRoles.value = []
    void fetchUsers({ tenantId: tenant.id, page: 1, search: '' })
  })

  function setKind(next: SupportKind) {
    if (!kinds.value.includes(next)) return
    kind.value = next
    error.value = ''
  }

  function applyRoles(next: string[]) {
    roleFilter.value = next
    selectedUser.value = null
    if (selectedTenant.value) void fetchUsers({ tenantId: selectedTenant.value.id, page: 1, search: userSearch.value })
  }

  const toggleRole = (role: string) => applyRoles(roleFilter.value.includes(role) ? roleFilter.value.filter((item) => item !== role) : [...roleFilter.value, role])
  const clearRoles = () => applyRoles([])

  function searchUsers(value: string) {
    userSearch.value = value
    if (selectedTenant.value) void fetchUsers({ tenantId: selectedTenant.value.id, page: 1, search: value })
  }

  async function enter(params: EnterParams) {
    const response = await platformFetch('/api/support/enter', { method: 'POST', body: JSON.stringify(params) })
    const json = (await response.json().catch(() => null)) as { code?: number; message?: string; data?: { token?: string; session?: SupportSessionView } } | null
    const token = json?.data?.token
    const view = json?.data?.session
    if (!response.ok || json?.code !== 200 || !token || !view) throw new Error(describeEnterError({ t, message: json?.message, status: response.status }))
    stashOriginCredentials()
    applySupportToken(token)
    const expiresAt = tokenExpiresAt(token) ?? Date.parse(view.expiresAt)
    writeStoredSession({ ...view, expiresAt: new Date(expiresAt).toISOString(), params })
    await swapBiToken(token)
    window.dispatchEvent(new CustomEvent('token-changed', { detail: { token } }))
    open.value = false
    setTimeout(() => location.reload(), 100)
  }

  async function confirm() {
    error.value = ''
    if (!selectedTenant.value || busy.value) return
    if (kind.value === 'role' && !selectedRole.value) return
    if (kind.value === 'user' && !selectedUser.value) return
    busy.value = true
    try {
      await enter(enterBody({ kind: kind.value, tenant: selectedTenant.value, role: selectedRole.value, user: selectedUser.value }))
    } catch (failure) {
      error.value = failure instanceof Error ? failure.message : String(failure)
      busy.value = false
    }
  }

  async function exit(reason: 'manual' | 'auto' = 'manual') {
    if (exiting) return
    exiting = true
    error.value = ''
    const stored = readStoredSession()
    if (stored?.id) await platformFetch('/api/support/exit', { method: 'POST', body: JSON.stringify({ sessionId: stored.id }) }).catch(() => undefined)
    const origin = restoreOriginCredentials()
    window.dispatchEvent(new CustomEvent('token-changed', { detail: { token: origin } }))
    if (reason === 'auto') {
      sessionStorage.setItem(SUPPORT_ENDED_NOTICE_KEY, '1')
      location.reload()
    } else location.href = location.origin
  }

  async function extend() {
    const stored = readStoredSession()
    if (!stored || busy.value) return
    busy.value = true
    notice.value = null
    try {
      await enter(stored.params)
    } catch (failure) {
      busy.value = false
      notice.value = { message: failure instanceof Error ? failure.message : String(failure) }
    }
  }

  watch(
    session,
    (value, _previous, onCleanup) => {
      if (!value) {
        remainingMs.value = null
        warned = false
        return
      }
      const tick = () => {
        const remaining = (tokenExpiresAt(getCurrentToken()) ?? Date.parse(value.expiresAt)) - Date.now()
        remainingMs.value = Math.max(0, remaining)
        if (remaining <= 0) return void exit('auto')
        if (remaining > EXPIRY_WARNING_MS || warned) return
        warned = true
        const minutes = Math.max(1, Math.ceil(remaining / 60_000))
        notice.value = { message: t('support.ending', minutes), action: { label: t('support.extend'), onClick: () => void extend() } }
      }
      tick()
      const timer = setInterval(tick, 15_000)
      onCleanup(() => clearInterval(timer))
    },
    { immediate: true },
  )

  const canConfirm = computed(
    () =>
      !!selectedTenant.value &&
      !busy.value &&
      !originExpired.value &&
      kinds.value.includes(kind.value) &&
      (kind.value === 'tenant' || (kind.value === 'role' && !!selectedRole.value) || (kind.value === 'user' && !!selectedUser.value)),
  )
  const confirmLabel = computed(() => enterButtonLabel({ t, kind: kind.value, tenant: selectedTenant.value, role: selectedRole.value, user: selectedUser.value }))

  return reactive({
    open,
    setOpen: (value: boolean) => (open.value = value),
    canSwitch,
    kinds,
    session,
    remainingMs,
    realIdentity,
    originExpired,
    notice,
    dismissNotice: () => (notice.value = null),
    busy,
    error,
    setError: (value: string) => (error.value = value),
    tenants,
    tenantsLoading,
    recentTenants,
    selectedTenant,
    setSelectedTenant: (value: TenantItem | null) => (selectedTenant.value = value),
    kind,
    setKind,
    roles,
    rolesLoading,
    selectedRole,
    setSelectedRole: (value: string | null) => (selectedRole.value = value),
    roleFilter,
    toggleRole,
    clearRoles,
    availableRoles,
    selectedUser,
    setSelectedUser: (value: UserItem | null) => (selectedUser.value = value),
    userState,
    userSearch,
    searchUsers,
    fetchUsers,
    confirm,
    canConfirm,
    confirmLabel,
    exit,
    extend,
  })
}

export type SupportAccess = ReturnType<typeof useSupportAccess>
