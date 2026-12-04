import type { H3Event } from 'h3'
import { defineEventHandler, getQuery, getRequestHeader, getRouterParam, readRawBody, setResponseHeader, setResponseStatus } from 'h3'
import { useRuntimeConfig } from '#imports'
import { grants } from '#shared/roles'
import { identity } from '../../utils/identity'
import { base, credential, Refusal, type Holder } from '../../utils/tandem'

const forwarded = ['accept', 'accept-language', 'content-type', 'content-encoding', 'if-none-match']
const returned = ['content-type', 'content-disposition', 'cache-control', 'etag', 'retry-after', 'x-request-id']
const personal = /^((GET|POST) api\/me\/device|POST api\/me\/(keys|authorizations|deletion-request|tokens\/[^/]+\/revoke)|DELETE api\/me\/(keys|sent-shares)\/[^/]+)$/

function fail(event: H3Event, status: number, code: string) {
  setResponseStatus(event, status)
  return { error: { code, message: code } }
}

async function holder(event: H3Event, path: string): Promise<Holder> {
  const { id, email, name, tenant, roles, support } = await identity(event)
  if (!tenant) throw new Refusal(403, 'forbidden')
  if (support && personal.test(`${event.method} ${path}`)) throw new Refusal(403, 'impersonation')
  const granted = grants({ roles, mapping: useRuntimeConfig(event).public.roles, kind: support ?? undefined })
  if (support === 'tenant' || support === 'role') {
    if (!granted.length) throw new Refusal(403, 'unsupported')
    return { tenant, roles: granted }
  }
  if (!email) throw new Refusal(403, 'forbidden')
  return { tenant, person: { id, email, name: name || email, roles: granted } }
}

export default defineEventHandler(async (event) => {
  const path = getRouterParam(event, 'path') ?? ''
  if (!path.startsWith('api/') || path.startsWith('api/auth/') || path.startsWith('api/system/')) return fail(event, 404, 'not_found')
  try {
    const who = await holder(event, path)
    const body = ['GET', 'HEAD'].includes(event.method) ? undefined : await readRawBody(event, false)
    const query = new URLSearchParams(getQuery(event) as Record<string, string>).toString()
    const send = async (key: string) => {
      const headers = new Headers({ authorization: `Bearer ${key}` })
      for (const name of forwarded) {
        const value = getRequestHeader(event, name)
        if (value) headers.set(name, value)
      }
      return fetch(`${base()}/${path}${query ? `?${query}` : ''}`, { method: event.method, headers, body: body && new Uint8Array(body) }).catch(() => {
        throw new Refusal(503, 'unavailable')
      })
    }
    const current = await credential(who)
    let response = await send(current)
    if (response.status === 401) response = await send(await credential(who, current))
    for (const name of returned) {
      const value = response.headers.get(name)
      if (value) setResponseHeader(event, name, value)
    }
    setResponseStatus(event, response.status)
    return response.body
  } catch (error) {
    if (error instanceof Refusal) return fail(event, error.status, error.code)
    throw error
  }
})
