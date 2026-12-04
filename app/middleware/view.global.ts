import { defineNuxtRouteMiddleware, navigateTo, useRuntimeConfig } from '#imports'
import { currentView, home, permitted } from '~/utils'

export default defineNuxtRouteMiddleware((to) => {
  const view = currentView(useRuntimeConfig().public.roles)
  const target = home(view)
  if (to.path !== target && !permitted(to.path, view)) return navigateTo(target, { replace: true })
})
