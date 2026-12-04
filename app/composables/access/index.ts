import type { Requirement } from '~/common'
import { holds } from '~/common'
import { useGetMe } from '~/queries/api'

export function useAccess() {
  const { data: me } = useGetMe()
  return (requirement: Requirement) => !!me.value && holds(me.value.permissions, requirement)
}
