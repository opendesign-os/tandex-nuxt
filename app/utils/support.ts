import { decode } from './identity'

type Translate = (key: string, values?: Record<string, unknown>) => string

export type SupportKind = 'tenant' | 'role' | 'user'
const SUPPORT_KINDS: SupportKind[] = ['tenant', 'role', 'user']

const ENTER_ALLOWED_ROLES = ['superAdmin', 'support']
const ENTER_ROLES: Record<SupportKind, string[]> = {
  tenant: ENTER_ALLOWED_ROLES,
  role: ENTER_ALLOWED_ROLES,
  user: ENTER_ALLOWED_ROLES,
}

export interface SupportSessionView {
  id: string
  kind: SupportKind
  tenantId: string
  tenantName: string
  role?: string
  user?: { id: string; name: string; email: string }
  actorUserId?: string
  actorEmail?: string
  startedAt?: string
  expiresAt: string
  endedAt?: string
  status?: 'active' | 'ended' | 'expired'
}

export interface EnterParams {
  tenantId: string
  role?: string
  userId?: string
}

export interface StoredSupportSession extends SupportSessionView {
  expiresAt: string
  params: EnterParams
}

export interface TenantItem {
  id: string
  name: string
  microsoftTenantId?: string
  createdAt?: string
  userCount?: number
}

export function pickRecentTenants({ recent, tenants, exclude }: { recent: ReadonlyArray<{ id: string }>; tenants: readonly TenantItem[]; exclude?: string }) {
  const byId = new Map(tenants.map((tenant) => [tenant.id, tenant]))
  const picked: TenantItem[] = []
  for (const item of recent) {
    const tenant = byId.get(item.id)
    if (!tenant || tenant.id === exclude || picked.some((other) => other.id === tenant.id)) continue
    picked.push(tenant)
    if (picked.length >= 5) break
  }
  return picked
}

export interface UserItem {
  id: string
  username?: string
  email?: string
  displayName: string
  roles: string[]
}

export interface RoleItem {
  id: string
  name: string
  description: string
}

export interface PaginatedState<T> {
  items: T[]
  page: number
  pageSize: number
  total: number
  loading: boolean
  search: string
}

export function initPagination<T>(): PaginatedState<T> {
  return { items: [], page: 1, pageSize: 10, total: 0, loading: false, search: '' }
}

export function rolesOf(payload: Record<string, unknown> | null | undefined): string[] {
  const raw = payload?.roles
  const list = Array.isArray(raw) ? raw : typeof raw === 'string' ? [raw] : []
  return list.map(String)
}

const lower = (list: string[]) => list.map((role) => role.toLowerCase())

export function allowedKinds(roles: string[]): SupportKind[] {
  const have = new Set(lower(roles))
  return SUPPORT_KINDS.filter((kind) => lower(ENTER_ROLES[kind]).some((role) => have.has(role)))
}

export function tokenExpiresAt(token: string | null | undefined) {
  const exp = decode(token)?.exp
  return typeof exp === 'number' ? exp * 1000 : undefined
}

export function tokenExpiring(token: string | null | undefined) {
  const at = tokenExpiresAt(token)
  return at === undefined || at - Date.now() <= 60_000
}

export function isImpersonationPayload(decoded: Record<string, unknown> | null | undefined) {
  if (!decoded) return false
  if (decoded.actor_type === 'platform') return true
  return !!(decoded.originalTenantId || decoded.originalTenant || decoded.originalId || decoded.originalRoles)
}

export function formatRemaining(t: Translate, ms: number) {
  if (ms < 60_000) return t(ms <= 0 ? 'support.remaining.none' : 'support.remaining.minute')
  const minutes = Math.floor(ms / 60_000)
  if (minutes < 60) return t('support.remaining.minutes', { minutes })
  const hours = Math.floor(minutes / 60)
  return minutes % 60 ? t('support.remaining.mixed', { hours, minutes: String(minutes % 60).padStart(2, '0') }) : t('support.remaining.hours', { hours })
}

export function sessionIdentityLabel(t: Translate, session: Pick<StoredSupportSession, 'kind' | 'role' | 'user'> | null | undefined) {
  if (!session) return ''
  if (session.kind === 'tenant') return t('support.mspbots')
  if (session.kind === 'role') return t('support.identityRole', { role: session.role ?? '' }).trim()
  return session.user?.name || session.user?.email || session.user?.id || t('support.identityUser')
}

export function enterButtonLabel({ t, kind, tenant, role, user }: { t: Translate; kind: SupportKind; tenant: TenantItem | null; role: string | null; user: UserItem | null }) {
  if (!tenant) return t('support.enter')
  if (kind === 'tenant') return t('support.enterTenant', { tenant: tenant.name })
  if (kind === 'role') return role ? t('support.enterRole', { role }) : t('support.enterAnyRole')
  return user ? t('support.enterUser', { user: user.displayName }) : t('support.enterAnyUser')
}

export function enterBody({ kind, tenant, role, user }: { kind: SupportKind; tenant: TenantItem; role: string | null; user: UserItem | null }): EnterParams {
  if (kind === 'role' && role) return { tenantId: tenant.id, role }
  if (kind === 'user' && user) return { tenantId: tenant.id, userId: user.id }
  return { tenantId: tenant.id }
}

export function describeEnterError({ t, message, status }: { t: Translate; message?: string; status: number }) {
  const reason = (message || '').trim() || (status ? `HTTP ${status}` : t('support.unknown'))
  if (/unsupported_grant_type|token exchange/i.test(reason)) return t('support.exchange', { reason })
  return t('support.failed', { reason })
}

export const SUPPORT_ENDED_NOTICE_KEY = 'mb.support.ended'
export const EXPIRY_WARNING_MS = 5 * 60_000
