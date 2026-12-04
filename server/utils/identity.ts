import type { H3Event } from 'h3'
import type { Kind } from '#shared/roles'
import { getHeader } from 'h3'
import { useRuntimeConfig } from '#imports'
import { createRemoteJWKSet, decodeJwt, jwtVerify, type JWTPayload } from 'jose'
import { Refusal } from './tandem'

const issuer = process.env.LOGTO_ISSUER
const jwks = process.env.LOGTO_JWKS_URI || (issuer ? `${issuer}/jwks` : undefined)
const audience = process.env.LOGTO_AUDIENCE || process.env.LOGTO_API_RESOURCE || (issuer ? `https://${new URL(issuer).host}/api` : undefined)
const keys = jwks ? createRemoteJWKSet(new URL(jwks)) : undefined
const kinds: Kind[] = ['tenant', 'role', 'user']

async function verify(event: H3Event, token: string): Promise<JWTPayload | null> {
  const { devToken } = useRuntimeConfig(event).public
  if (devToken && token === devToken) return process.env.ENV === 'dev' ? decodeJwt(token) : null
  if (!keys) return null
  return jwtVerify(token, keys, { issuer, ...(audience ? { audience } : {}) })
    .then(({ payload }) => payload)
    .catch(() => null)
}

function support(payload: JWTPayload) {
  if (payload.actor_type !== 'platform') return null
  const kind = (payload.support_session as { kind?: unknown } | undefined)?.kind as Kind
  if (!kinds.includes(kind)) throw new Refusal(403, 'forbidden')
  return kind
}

export async function identity(event: H3Event) {
  const token = getHeader(event, 'authorization')?.replace(/^Bearer\s+/i, '').trim()
  const payload = token ? await verify(event, token) : null
  if (!payload) throw new Refusal(401, 'unauthenticated')
  const tenant = payload.tenant as { name?: string } | undefined
  return {
    id: String(payload.sub ?? ''),
    email: typeof payload.email === 'string' ? payload.email.toLowerCase() : null,
    name: String(payload.displayName ?? payload.name ?? payload.username ?? ''),
    tenant: typeof payload.tenantId === 'string' ? { id: payload.tenantId, name: tenant?.name ?? payload.tenantId } : null,
    roles: Array.isArray(payload.roles) ? payload.roles.map(String) : [],
    support: support(payload),
  }
}
