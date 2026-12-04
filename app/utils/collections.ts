import type { GetOrgListParams, GetOrgOverviewParams } from '~/models/api'
import { getGetOrgListQueryKey, getGetOrgListUrl, getListOrgMembersQueryKey, getListOrgMembersUrl, getOrgList, listOrgMembers } from '~/queries/api'

type Range = NonNullable<GetOrgOverviewParams['range']>

export const roster = (search: { scope: string; project: string; range: Range }) => ({
  fetch: listOrgMembers,
  key: getListOrgMembersQueryKey,
  url: getListOrgMembersUrl,
  params: { scope: search.scope || undefined, project: search.project || undefined, range: search.range },
  sort: [{ id: 'turns', desc: true }],
})

export const cohort = (search: { scope: string; kind: GetOrgListParams['kind'] }) => ({
  fetch: getOrgList,
  key: getGetOrgListQueryKey,
  url: getGetOrgListUrl,
  params: { scope: search.scope || undefined, kind: search.kind },
  sort: [{ id: 'turns', desc: search.kind === 'heavy' }],
})
