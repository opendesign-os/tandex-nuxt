import { computed } from 'vue'
import { useI18n } from '#imports'

export function useLanguage() {
  const { locale, locales, setLocale } = useI18n()
  const language = computed({ get: () => locale.value, set: (value) => void setLocale(value) })
  const languages = computed(() => locales.value.map((item) => ({ value: item.code, label: item.name ?? item.code })))
  return { language, languages }
}
