const DEV_USER_ID = '19cc2e98-bb84-4ad4-a146-e4292b869112'
const DEV_TENANT_ID = 'uc1dnhtl1io4ohbz7t0d3'
const DEV_TENANT_NAME = 'MSPbots.ai'

export const DEV_TOKEN_PAYLOAD: Record<string, unknown> = {
  iss: 'mspbots:dev',
  sub: DEV_USER_ID,
  id: DEV_USER_ID,
  userId: DEV_USER_ID,
  email: 'develop@mspbots.ai',
  name: 'Developer',
  given_name: 'Developer',
  username: 'developer',
  displayName: 'Developer',
  roles: ['superAdmin', 'dev', 'admin', 'user'],
  role: 'superAdmin',
  scope: 'openid profile email',
  tenantId: DEV_TENANT_ID,
  tenantName: DEV_TENANT_NAME,
  tenant: { id: DEV_TENANT_ID, name: DEV_TENANT_NAME },
  actor_type: 'user',
}

const b64url = (value: unknown) => Buffer.from(JSON.stringify(value), 'utf8').toString('base64url')

export const DEV_TOKEN = `${b64url({ alg: 'none', typ: 'JWT' })}.${b64url(DEV_TOKEN_PAYLOAD)}.`

export function devIdentityEnabled(value: string | undefined = process.env.ENV): boolean {
  return value === 'dev'
}

export function devIdentityNearMiss(value: string | undefined = process.env.ENV): string | undefined {
  if (value === undefined || value === 'dev') return undefined
  return value.trim().toLowerCase() === 'dev' ? value : undefined
}

export function devIdentityHint(nearMiss: string): string {
  return `ENV=${nearMiss} does not enable the local dev identity — the switch is exactly "ENV=dev", lowercase (it is matched case-sensitively on purpose, so a deployed ENV=DEV can never skip token verification). Local sign-in is OFF: the UI stays unauthenticated and API calls arrive with no user or tenant.`
}
