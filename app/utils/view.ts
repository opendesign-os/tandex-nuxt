import { grants } from '#shared/roles'
import { decode } from './identity'
import { inSupportSession } from './session'
import { getCurrentToken, readStoredSession } from './storage'
import { rolesOf } from './support'

export interface View {
  personal: boolean
  organization: boolean
  roles: string[]
}

const areas: Record<string, 'personal' | 'organization'> = { me: 'personal', org: 'organization', admin: 'organization' }

export function currentView(mapping: Readonly<Record<string, readonly string[]>>): View {
  const kind = inSupportSession() ? readStoredSession()?.kind : undefined
  const roles = grants({ roles: rolesOf(decode(getCurrentToken())), mapping, kind }).sort()
  return { personal: !kind || kind === 'user', organization: roles.length > 0, roles }
}

export const permitted = (path: string, view: View) => {
  const area = areas[path.split('/')[1] ?? '']
  return !area || view[area]
}

export const home = (view: View) => (!view.personal && view.organization ? '/org' : '/me')
