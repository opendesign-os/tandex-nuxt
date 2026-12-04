import { useGetMe, useGetRegistry } from '~/queries/api'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

export function useRegistry() {
  const { t, te } = useI18n()
  const { data: me } = useGetMe()

  const { data: registry } = useGetRegistry({ query: { enabled: computed(() => !!me.value), staleTime: Number.POSITIVE_INFINITY } })

  const permission = (name: string) => (te(`permission.${name}`) ? t(`permission.${name}`) : name)

  return { registry, permission }
}
