import type { View } from '~/utils'
import { ref } from 'vue'
import { currentView } from '~/utils'
import { useRuntimeConfig } from '#imports'
import { useTokenChanged } from './token'

export function useView() {
  const { roles } = useRuntimeConfig().public
  const view = ref<View>({ personal: true, organization: false, roles: [] })
  useTokenChanged(() => (view.value = currentView(roles)))
  return view
}
