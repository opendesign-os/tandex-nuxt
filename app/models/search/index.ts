import { z } from 'zod'
import {
  GetMyReportParams,
  getMyReportParamsRangeDefault,
  GetOrgListParams,
  GetOrgOverviewParams,
  ListConversationsParams,
  listConversationsParamsDaysDefault,
  Share,
} from '../api'

const text = z.string().default('').catch('')
const scope = GetOrgOverviewParams.shape.scope.unwrap().default('').catch('')
const project = GetOrgOverviewParams.shape.project.unwrap().or(z.literal('')).default('').catch('')
const range = GetMyReportParams.shape.range.catch(getMyReportParamsRangeDefault)

export const RangeSearch = z.object({ range })

export const SharesSearch = z.object({
  share: Share.shape.id.or(z.literal('')).default('').catch(''),
  filter: z.enum(['all', 'unread']).default('all').catch('all'),
})

export const ScopeSearch = z.object({ scope, range })

export const ReportSearch = ScopeSearch.extend({ project })

export const ListsSearch = z.object({
  scope,
  kind: GetOrgListParams.shape.kind.default('heavy').catch('heavy'),
})

export const ConversationsSearch = z.object({
  member: z.uuid().or(z.literal('')).default('').catch(''),
  days: ListConversationsParams.shape.days.catch(listConversationsParamsDaysDefault),
  session: text,
})

export const AuthorizeSearch = z.object({
  client_id: text,
  redirect_uri: text,
  code_challenge: text,
  code_challenge_method: text,
  state: text,
})

export const DeviceSearch = z.object({ user_code: text })
