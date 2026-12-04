import tailwindcss from '@tailwindcss/vite'
import { DEV_TOKEN, DEV_TOKEN_PAYLOAD, devIdentityEnabled, devIdentityHint, devIdentityNearMiss } from '@mspbots/auth/dev-user'

const developer = DEV_TOKEN_PAYLOAD as { displayName: string; email: string; tenant: { name: string } }

export default defineNuxtConfig({
  compatibilityDate: '2026-12-04',
  ssr: false,
  app: { baseURL: process.env.BASE_URL || '/' },
  devServer: { port: 39400 },
  pages: { pattern: ['**/*.vue', '!**/-components/**'] },
  modules: ['@nuxtjs/i18n'],
  components: { dirs: [] },
  imports: { scan: false },
  css: ['~/assets/css/main.css'],
  typescript: { tsConfig: { compilerOptions: { noUncheckedIndexedAccess: false } } },
  vite: { plugins: [tailwindcss()] },
  runtimeConfig: { public: { roles: { admin: ['admin', 'reviewer'] } as Record<string, string[]>, devToken: '' } },
  $development: { runtimeConfig: { public: { devToken: devIdentityEnabled() ? DEV_TOKEN : '' } } },
  hooks: {
    ready(nuxt) {
      if (!nuxt.options.dev) return
      const nearMiss = devIdentityNearMiss()
      if (nearMiss) console.warn(`[mspbots] ${devIdentityHint(nearMiss)}`)
      else if (devIdentityEnabled()) console.info(`[mspbots] dev identity on — signed in locally as ${developer.displayName} <${developer.email}>, tenant ${developer.tenant.name}`)
      else console.warn('[mspbots] dev identity off — no local sign-in, so the UI stays unauthenticated and API calls carry no user or tenant. Set ENV=dev in .env for the local identity.')
    },
  },
  i18n: {
    strategy: 'no_prefix',
    defaultLocale: 'zh-CN',
    locales: [
      { code: 'zh-CN', language: 'zh-CN', name: '简体中文', file: 'zh-CN.ts' },
      { code: 'en-US', language: 'en-US', name: 'English', file: 'en-US.ts' },
    ],
    detectBrowserLanguage: { useCookie: true, cookieKey: 'language', fallbackLocale: 'zh-CN' },
    experimental: { typedOptionsAndMessages: 'default' },
  },
})
