import { useAccess } from '~/composables'
import { useGetMe, useGetRegistry, useListRoles } from '~/queries/api'
import { computed } from 'vue'
import { useGlossary } from './glossary'

export function useRegistry() {
  const glossary = useGlossary()
  const allows = useAccess()
  const { data: me } = useGetMe()

  const { data: registry } = useGetRegistry({ query: { enabled: computed(() => !!me.value), staleTime: Number.POSITIVE_INFINITY } })
  const { data: list } = useListRoles({ limit: 200 }, { query: { enabled: computed(() => allows({ permission: 'iam.roles.read' })) } })

  const roles = computed(() => list.value?.items)

  return { registry, roles, ...glossary }
}
