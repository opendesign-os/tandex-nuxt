import { createGlobalState, usePreferredDark, useStorage } from '@vueuse/core'
import { computed, shallowRef, watchEffect } from 'vue'

export type Theme = 'light' | 'dark' | 'system'

const themes: Theme[] = ['light', 'dark', 'system']
const valid = (value: unknown): value is Theme => themes.includes(value as Theme)

interface Wujie {
  props?: Record<string, unknown>
  bus?: { $on: (event: string, handler: (value: unknown) => void) => void }
}

export const useTheme = createGlobalState(() => {
  const wujie = (window as Window & { $wujie?: Wujie }).$wujie
  const stored = useStorage<string>('theme', 'system', localStorage, { writeDefaults: false })
  const system = usePreferredDark()
  const host = shallowRef<Theme>()

  if (wujie) {
    const initial = wujie.props?.themePreference ?? wujie.props?.theme ?? stored.value
    host.value = valid(initial) ? initial : undefined
    wujie.bus?.$on('event:theme:preference', (value) => valid(value) && (host.value = value))
    wujie.bus?.$on('event:theme', (value) => (value === 'light' || value === 'dark') && (host.value = value))
  }

  const theme = computed<Theme>({ get: () => (valid(stored.value) ? stored.value : 'system'), set: (value) => (stored.value = value) })
  const resolved = computed(() => {
    const value = host.value ?? theme.value
    return value === 'system' ? (system.value ? 'dark' : 'light') : value
  })

  watchEffect(() => {
    const root = document.documentElement
    root.classList.remove('light', 'dark')
    root.classList.add(resolved.value)
    root.style.colorScheme = resolved.value
  })

  return { theme, resolved }
})
