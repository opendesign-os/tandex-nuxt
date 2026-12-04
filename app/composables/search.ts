import type { z } from 'zod'
import { computed } from 'vue'
import { navigateTo, useRoute } from '#imports'

type Values = Record<string, unknown>

const read = (value: unknown) => {
  if (typeof value !== 'string') return value
  try {
    return JSON.parse(value)
  } catch {
    return value
  }
}

const write = (value: unknown) => (typeof value === 'string' && read(value) === value ? value : JSON.stringify(value))

export function useSearch<Schema extends z.ZodType<Values>>(schema: Schema) {
  const route = useRoute()
  const defaults = schema.parse({})
  const search = computed(() => schema.parse(Object.fromEntries(Object.entries(route.query).map(([key, value]) => [key, read(value)]))))

  function navigate({ search: next, replace }: { search: Partial<z.output<Schema>> | ((previous: z.output<Schema>) => Partial<z.output<Schema>>); replace?: boolean }) {
    const values: Values = typeof next === 'function' ? next(search.value) : next
    const query = Object.fromEntries(Object.entries(values).filter(([key, value]) => value !== undefined && JSON.stringify(value) !== JSON.stringify(defaults[key])).map(([key, value]) => [key, write(value)]))
    return navigateTo({ path: route.path, query }, { replace })
  }

  return { search, navigate }
}

export const location = (path: string, search: Values) => ({
  path,
  query: Object.fromEntries(Object.entries(search).filter(([, value]) => value !== undefined && value !== '').map(([key, value]) => [key, write(value)])),
})
