import { computed, shallowRef } from 'vue'
import { useI18n } from 'vue-i18n'
import { decode, getCurrentToken, getOriginToken, getTenantName, pickString } from '~/utils'
import { useTokenChanged } from './token'

interface UserInfo {
  name: string
  email: string
  avatar: string
  tenantName: string
  realIdentity: { name: string; email: string } | null
}

const nameKeys = ['name', 'given_name', 'username']
const emailKeys = ['email', 'preferred_username']

const read = () => ({ id: decode(localStorage.getItem('id_token')), access: decode(getCurrentToken()), origin: decode(getOriginToken()) })

export function useUser() {
  const { t } = useI18n()
  const tokens = shallowRef(read())
  useTokenChanged(() => (tokens.value = read()))

  return computed<UserInfo>(() => {
    const { id, access, origin } = tokens.value
    const supportSession = access?.actor_type === 'platform' && !!origin
    const delegated = supportSession && !!access?.act
    const fromId = (keys: string[]) => pickString(id, keys)
    const fromAccess = (keys: string[]) => pickString(access, keys)
    return {
      name: (delegated ? fromAccess(['displayName', 'name', 'username']) || fromId(nameKeys) : fromId(nameKeys) || fromAccess(['name', 'username'])) || t('shell.user'),
      email: (delegated ? fromAccess(emailKeys) || fromId(emailKeys) : fromId(emailKeys) || fromAccess(emailKeys)) || 'user@example.com',
      avatar: delegated ? '' : fromId(['picture', 'avatar']) || fromAccess(['picture', 'avatar']) || '',
      tenantName: getTenantName(access),
      realIdentity: supportSession
        ? {
            name: fromId(nameKeys) || pickString(origin, ['displayName', 'name', 'username']) || t('shell.you'),
            email: fromId(emailKeys) || pickString(origin, emailKeys) || '',
          }
        : null,
    }
  })
}
