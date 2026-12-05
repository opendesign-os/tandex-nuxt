<script setup lang="ts">
import { useQueryClient } from '@tanstack/vue-query'
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { Navigation, Palette, Rail, Topbar } from '~/components'
import { Empty, EmptyDescription, EmptyHeader } from '~/components/ui/empty'
import { SidebarProvider } from '~/components/ui/sidebar'
import { useView } from '~/composables'
import { home, permitted } from '~/utils'
import { navigateTo, useRoute } from '#imports'

const { t } = useI18n()
const view = useView()
const route = useRoute()
const queryClient = useQueryClient()

watch(
  () => view.value.roles.join(' '),
  () => {
    void queryClient.resetQueries()
    if (!permitted(route.path, view.value)) void navigateTo(home(view.value), { replace: true })
  },
)

const palette = ref(false)
const embedded = '$wujie' in window
const blank = computed(() => !view.value.personal && !view.value.organization)
</script>

<template>
  <SidebarProvider class="relative h-svh overflow-hidden bg-muted">
    <a href="#main" class="sr-only z-50 rounded-md bg-card px-3 py-2 text-sm shadow-card focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:ring-2 focus:ring-ring/50">{{ t('shell.skip') }}</a>
    <Rail @command="palette = true" />
    <div class="my-2 mr-2 flex min-w-0 flex-1 overflow-hidden rounded-2xl border bg-card shadow-xs">
      <Navigation v-if="!blank" @command="palette = true" />
      <div class="flex min-w-0 flex-1 flex-col">
        <Topbar v-if="!embedded" @search="palette = true" />
        <main id="main" tabindex="-1" class="relative min-h-0 flex-1 overflow-y-auto bg-canvas outline-none" data-scroll-restoration-id="main">
          <Empty v-if="blank" class="h-full">
            <EmptyHeader>
              <EmptyDescription>{{ t('error.unsupported') }}</EmptyDescription>
            </EmptyHeader>
          </Empty>
          <slot v-else />
        </main>
      </div>
    </div>
    <Palette v-model:open="palette" />
  </SidebarProvider>
</template>
