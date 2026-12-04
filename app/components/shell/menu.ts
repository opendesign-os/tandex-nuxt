import type { Component, MaybeRefOrGetter } from 'vue'
import { BellOff, FolderKanban, FolderSync, House, Inbox, KeyRound, KeySquare, LayoutDashboard, LayoutGrid, ListChecks, MessagesSquare, Plug, ShieldCheck, Trash2, Users } from '@lucide/vue'
import { useView } from '~/composables'
import { useRoute } from '#imports'
import { computed, onScopeDispose, shallowRef, toValue } from 'vue'
import { useI18n } from 'vue-i18n'
import { permitted } from '~/utils'
import { useNotices } from './notices'

export interface Target {
  to: string
  query?: Record<string, string>
  exact?: boolean
}

const pages = {
  report: { label: 'shell.pages.me.report', icon: House, link: { to: '/me', exact: true } },
  plugin: { label: 'shell.pages.me.plugin', icon: Plug, link: { to: '/me/plugin' } },
  credentials: { label: 'shell.pages.me.keys', icon: KeySquare, link: { to: '/me/keys' } },
  shares: { label: 'shell.pages.me.shares', icon: Inbox, link: { to: '/me/shares' } },
  overview: { label: 'shell.pages.org.overview', icon: LayoutDashboard, link: { to: '/org', exact: true } },
  activity: { label: 'shell.pages.org.members', icon: Users, link: { to: '/org/members' } },
  spending: { label: 'shell.pages.org.projects', icon: FolderKanban, link: { to: '/org/projects' } },
  lists: { label: 'shell.pages.org.lists', icon: ListChecks, link: { to: '/org/lists' } },
  keys: { label: 'shell.pages.admin.keys', icon: KeySquare, link: { to: '/admin/keys' } },
  scim: { label: 'shell.pages.admin.scim', icon: FolderSync, link: { to: '/admin/scim' } },
  tokens: { label: 'shell.pages.admin.tokens', icon: KeyRound, link: { to: '/admin/tokens' } },
  deletions: { label: 'shell.pages.admin.deletions', icon: Trash2, link: { to: '/admin/deletions' } },
  silence: { label: 'shell.pages.admin.silence', icon: BellOff, link: { to: '/admin/silence' } },
  conversations: { label: 'shell.pages.admin.conversations', icon: MessagesSquare, link: { to: '/admin/conversations' } },
}

const actions = [{ label: 'shell.actions.link', icon: Plug, link: { to: '/me/plugin' } }]

interface Page {
  label: string
  icon: Component
  link: Target
}

export function useAreas() {
  const { t } = useI18n()
  const notices = useNotices()
  const view = useView()

  return computed(() => {
    const titled = (page: Page) => ({ ...page, title: t(page.label) })
    const definitions = [
      { key: 'me', icon: House, sections: [{ label: 'shell.sections.main', pages: [pages.report, pages.plugin, pages.credentials, ...(notices.value.shared ? [pages.shares] : [])] }] },
      { key: 'org', icon: LayoutGrid, sections: [{ label: 'shell.sections.main', pages: [pages.overview, pages.activity, pages.spending, pages.lists] }] },
      {
        key: 'admin',
        icon: ShieldCheck,
        sections: [
          { label: 'shell.sections.access', pages: [pages.keys, pages.scim] },
          { label: 'shell.sections.data', pages: [pages.tokens, pages.deletions, pages.silence, pages.conversations] },
        ],
      },
    ]
    return definitions
      .filter((area) => permitted(`/${area.key}`, view.value))
      .map((area) => {
        const sections = area.sections.map((section) => ({ label: section.label, pages: section.pages.map(titled) })).filter((section) => section.pages.length)
        return { key: area.key, label: `shell.areas.${area.key}`, icon: area.icon, sections, entries: sections.flatMap((section) => section.pages) }
      })
      .filter((area) => area.entries.length)
  })
}

export function useActions() {
  const { t } = useI18n()
  const view = useView()
  return computed(() => actions.filter((action) => permitted(action.link.to, view.value)).map((action) => ({ ...action, title: t(action.label) })))
}

export function useArea() {
  const route = useRoute()
  const visible = useAreas()
  return computed(() => visible.value.find((area) => area.key === route.path.split('/')[1]) ?? visible.value[0])
}

export function useActive() {
  const route = useRoute()
  return (link: Target) =>
    (link.exact ? route.path === link.to : route.path === link.to || route.path.startsWith(`${link.to}/`)) &&
    Object.entries(link.query ?? {}).every(([key, value]) => route.query[key] === value)
}

export const target = (link: Target) => ({ path: link.to, query: link.query })

const crumb = shallowRef<MaybeRefOrGetter<string>>()

export function useCrumb(label: MaybeRefOrGetter<string>) {
  crumb.value = label
  onScopeDispose(() => {
    if (crumb.value === label) crumb.value = undefined
  })
}

export function useTrail() {
  const route = useRoute()
  const { t } = useI18n()
  return computed(() => [
    ...(route.meta.title ? [{ id: 'page', label: t(route.meta.title), to: route.matched.at(-1)?.path.split('/:')[0] }] : []),
    ...(crumb.value ? [{ id: 'crumb', label: toValue(crumb.value), to: undefined }] : []),
  ])
}
