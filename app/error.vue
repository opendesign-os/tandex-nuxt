<script setup lang="ts">
import type { NuxtError } from '#app'
import { CircleAlert, FileQuestion } from '@lucide/vue'
import { Logo } from '~/components'
import { Button } from '~/components/ui/button'

const props = defineProps<{ error: NuxtError }>()

const { t } = useI18n()
const missing = computed(() => props.error.statusCode === 404)
</script>

<template>
  <main class="grid min-h-svh place-items-center bg-background p-6">
    <section class="w-full max-w-100 space-y-6 rounded-2xl border bg-card p-8 text-center shadow-xs">
      <Logo class="mx-auto text-primary" />
      <span class="mx-auto grid size-12 place-items-center rounded-full" :class="missing ? 'bg-muted text-muted-foreground' : 'bg-bad/10 text-bad'" aria-hidden="true">
        <component :is="missing ? FileQuestion : CircleAlert" class="size-5" />
      </span>
      <div class="space-y-1.5">
        <h1 class="text-lg font-semibold tracking-tight">
          {{ t(missing ? 'missing.title' : 'failure.title') }}
        </h1>
        <p class="text-muted-foreground">
          {{ missing ? t('missing.detail') : t('error.internal') }}
        </p>
      </div>
      <Button class="w-full" @click="clearError({ redirect: '/' })">
        {{ t(missing ? 'missing.back' : 'ui.retry') }}
      </Button>
    </section>
  </main>
</template>
