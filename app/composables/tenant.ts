import { ref } from 'vue'
import { getStoredTenantName } from '~/utils'
import { useTokenChanged } from './token'

export function useTenant() {
  const tenantName = ref('')
  useTokenChanged(() => (tenantName.value = getStoredTenantName()))
  return tenantName
}
