import { grants } from '#shared/roles'
import { decode } from './identity'
import { inSupportSession } from './session'
import { getCurrentToken, readStoredSession } from './storage'
import { rolesOf } from './support'

export interface View {
  personal: boolean
  organization: boolean
}

const areas: Record<string, keyof View> = { me: 'personal', org: 'organization', admin: 'organization' }

export function currentView(mapping: Readonly<Record<string, readonly string[]>>): View {
  const kind = inSupportSession() ? readStoredSession()?.kind : undefined
  return { personal: !kind || kind === 'user', organization: grants({ roles: rolesOf(decode(getCurrentToken())), mapping, kind }).length > 0 }
}

export const permitted = (path: string, view: View) => {
  const area = areas[path.split('/')[1] ?? '']
  return !area || view[area]
}

export const home = (view: View) => (!view.personal && view.organization ? '/org' : '/me')
