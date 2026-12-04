<script setup lang="ts">
import { Toaster } from '~/components/ui/sonner'
import { usePage, useTheme } from '~/composables'

const { t, locale } = useI18n()
const page = usePage()
useTheme()

useHead({ title: () => (page.value ? `${t(page.value)} · Tandem` : 'Tandem'), htmlAttrs: { lang: locale } })
</script>

<template>
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
  <Toaster />
</template>
