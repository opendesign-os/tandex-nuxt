import { useAccess } from '~/composables'
import { useListAdminDeletions, useListAdminSilences, useListReceivedShares, useListSentShares } from '~/queries/api'
import { computed } from 'vue'

const page = <T>(data?: { items: T[]; total: number }) => ({ items: data?.items ?? [], total: data?.total ?? 0 })

export function useNotices() {
  const allows = useAccess()

  const { data: received } = useListReceivedShares({ state: ['unread'] })
  const { data: sent } = useListSentShares({ limit: 1 })
  const { data: deletions } = useListAdminDeletions({ status: ['pending'] }, { query: { enabled: computed(() => allows({ permission: 'tandem.deletions.read' })) } })
  const { data: silences } = useListAdminSilences({ sort: '-detected_at' }, { query: { enabled: computed(() => allows({ permission: 'tandem.silences.read' })) } })

  return computed(() => ({
    shared: Object.values(received.value?.facets.state ?? {}).some(Boolean) || !!sent.value?.total,
    unread: page(received.value),
    pending: page(deletions.value),
    silent: page(silences.value),
  }))
}
