import { VueQueryPlugin } from '@tanstack/vue-query'
import { toast } from 'vue-sonner'
import { code, createQueryClient, status } from '~/queries'

export default defineNuxtPlugin((nuxtApp) => {
  const queryClient = createQueryClient((error) => {
    if (status(error) !== 401) toast.error(nuxtApp.$i18n.t(`error.${code(error)}`))
  })
  nuxtApp.vueApp.use(VueQueryPlugin, { queryClient })
})
