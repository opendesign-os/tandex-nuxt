import { and, eq, isNull, sql } from 'drizzle-orm'
import { LRUCache } from 'lru-cache'
import { migrated, tables, useDrizzle } from './drizzle'
import { open, seal } from './secret'

export interface Tenant {
  id: string
  name: string
}

export interface Person {
  id: string
  email: string
  name: string
  roles: string[]
}

export type Holder = { tenant: Tenant; person: Person } | { tenant: Tenant; roles: string[] }

interface Credential {
  id: string
  key: string
  roles: string[]
  expires: number
}

export class Refusal extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
  ) {
    super(code)
  }
}

const name = 'MSPbots platform'
const day = 86_400_000
const lifetime = 30 * day

export const base = () => (process.env.TANDEM_URL ?? '').replace(/\/+$/, '')

const authorization = () => `Bearer ${process.env.TANDEM_KEY ?? ''}`

async function post<T>(path: string, body: unknown): Promise<T> {
  const response = await fetch(`${base()}${path}`, {
    method: 'POST',
    headers: { authorization: authorization(), 'content-type': 'application/json' },
    body: JSON.stringify(body),
  }).catch(() => {
    throw new Refusal(503, 'unavailable')
  })
  if (response.ok) return (await response.json()) as T
  const code = ((await response.json().catch(() => null)) as { error?: { code?: string } } | null)?.error?.code
  if (response.status === 404) throw new Refusal(404, 'not_found')
  if (response.status === 409) throw new Refusal(409, code === 'member_inactive' ? 'member_inactive' : 'conflict')
  if (response.status === 429) throw new Refusal(429, 'rate_limited')
  throw new Refusal(503, 'unavailable')
}

const revoke = (id: string) => fetch(`${base()}/v1/keys/${id}`, { method: 'DELETE', headers: { authorization: authorization() } }).catch(() => undefined)

const organizations = new LRUCache<string, string, Tenant>({
  max: 10_000,
  ttl: 3_600_000,
  fetchMethod: async (_key, _stale, { context }) => {
    const organization = await post<{ id: string; active: boolean }>('/v1/organizations', { external_id: context.id, name: context.name })
    if (!organization.active) throw new Refusal(403, 'forbidden')
    return organization.id
  },
})

const roles = (holder: Holder) => [...('person' in holder ? holder.person.roles : holder.roles)].sort()

const slot = (holder: Holder) => ('person' in holder ? `${holder.tenant.id}\nuser ${holder.person.id}` : `${holder.tenant.id}\nroles ${roles(holder).join(' ')}`)

const same = (held: string[] | null, wanted: string[]) => held?.length === wanted.length && held.every((role, index) => role === wanted[index])

const register = async (organization: string, person: Person) =>
  (await post<{ id: string }>(`/v1/organizations/${organization}/members`, { external_id: person.id, email: person.email, name: person.name, roles: person.roles })).id

async function issue(holder: Holder): Promise<Credential> {
  const organization = (await organizations.fetch(`${holder.tenant.id}\n${holder.tenant.name}`, { context: holder.tenant }))!
  const expires_at = new Date(Date.now() + lifetime).toISOString()
  const issued =
    'person' in holder
      ? await post<{ id: string; key: string; expires_at: string | null }>(`/v1/organizations/${organization}/members/${await register(organization, holder.person)}/keys`, { name, expires_at })
      : await post<{ id: string; key: string; expires_at: string | null }>(`/v1/organizations/${organization}/keys`, { name, roles: roles(holder), expires_at })
  return { id: issued.id, key: issued.key, roles: roles(holder), expires: Date.parse(issued.expires_at ?? expires_at) }
}

function readable(row: typeof tables.keys.$inferSelect, wanted: string[]): Credential | undefined {
  if (!same(row.roles, wanted) || row.expiresAt.getTime() - Date.now() <= day) return undefined
  try {
    return { id: row.id, key: open(row.secret), roles: wanted, expires: row.expiresAt.getTime() }
  } catch {
    return undefined
  }
}

async function resolve(holder: Holder, stale?: string) {
  await migrated()
  const { keys } = tables
  const wanted = roles(holder)
  const subject = 'person' in holder ? eq(keys.userId, holder.person.id) : and(isNull(keys.userId), eq(keys.roles, wanted))
  const result = await useDrizzle().transaction(async (transaction) => {
    await transaction.execute(sql`select pg_advisory_xact_lock(hashtext(${slot(holder)}))`)
    if (stale) await transaction.update(keys).set({ revokedAt: new Date() }).where(and(eq(keys.id, stale), isNull(keys.revokedAt)))
    const [row] = await transaction
      .select()
      .from(keys)
      .where(and(eq(keys.tenantId, holder.tenant.id), subject, isNull(keys.revokedAt)))
      .limit(1)
    const current = row && readable(row, wanted)
    if (current) return { current }
    const issued = await issue(holder)
    if (row) await transaction.update(keys).set({ revokedAt: new Date() }).where(eq(keys.id, row.id))
    await transaction.insert(keys).values({
      id: issued.id,
      tenantId: holder.tenant.id,
      userId: 'person' in holder ? holder.person.id : null,
      roles: wanted,
      name,
      secret: seal(issued.key),
      issuedAt: new Date(),
      expiresAt: new Date(issued.expires),
    })
    return { current: issued, previous: row?.id }
  })
  if (result.previous) await revoke(result.previous)
  return result.current
}

const credentials = new LRUCache<string, Credential, { holder: Holder; stale?: string }>({
  max: 100_000,
  fetchMethod: async (_key, _value, { context: { holder, stale }, options }) => {
    const current = await resolve(holder, stale).catch((error: unknown) => {
      throw error instanceof Refusal ? error : new Refusal(503, 'unavailable')
    })
    options.ttl = Math.max(current.expires - day - Date.now(), 1)
    return current
  },
})

export async function credential(holder: Holder, rejected?: string) {
  const key = slot(holder)
  const cached = credentials.get(key)
  const stale = rejected !== undefined && cached?.key === rejected ? cached.id : undefined
  if (stale || (cached && !same(cached.roles, roles(holder)))) credentials.delete(key)
  return (await credentials.fetch(key, { context: { holder, stale } }))!.key
}
