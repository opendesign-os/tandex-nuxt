import { useEventListener } from '@vueuse/core'

export function useTokenChanged(handler: () => void) {
  handler()
  useEventListener(window, 'token-changed', handler)
}
