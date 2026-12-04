import { computed } from 'vue'
import { useRoute } from '#imports'

export function usePage() {
  const route = useRoute()
  return computed(() => route.meta.title)
}
