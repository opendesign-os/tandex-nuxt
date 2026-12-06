import type { Role } from '~/models/api'
import { useI18n } from 'vue-i18n'

export function useGlossary() {
  const { t, te } = useI18n()

  const named = (key: string, fallback: string) => (te(key) ? t(key) : fallback)
  const permission = (name: string) => named(`permission.${name}`, name)
  const title = (item: Pick<Role, 'slug' | 'name' | 'predefined'>) => (item.predefined ? named(`role.${item.slug}`, item.slug) : item.name)

  return { permission, title }
}
