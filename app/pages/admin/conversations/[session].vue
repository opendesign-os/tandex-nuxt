<script setup lang="ts">
import type { Turn } from '~/models/api'
import { ArrowLeft, Search } from '@lucide/vue'
import { Page, Panel, useCrumb } from '~/components'
import { usePlaceholder } from '~/composables'
import { compact } from '~~/i18n'
import { useGetConversation } from '~/queries/api'
import { Button } from '~/components/ui/button'
import { Input } from '~/components/ui/input'
import { useRoute } from '#imports'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { Exchange } from './-components'

definePageMeta({ title: 'shell.pages.admin.conversations' })

const route = useRoute()
const session = computed(() => String(route.params.session))

const { t, n, d } = useI18n()

const { data: transcript, isPending, error } = useGetConversation(() => encodeURIComponent(session.value), { query: { staleTime: Number.POSITIVE_INFINITY } })
const placeholder = usePlaceholder({ isPending, error }, () => t('conversations.absent'))

const query = ref('')
const matches = (turn: Turn) => {
  const wanted = query.value.trim().toLowerCase()
  return !wanted || [turn.prompt, turn.answer, ...turn.calls.flatMap((call) => [call.tool, call.input, call.output])].some((text) => text.toLowerCase().includes(wanted))
}
const turns = computed(() => (transcript.value?.turns ?? []).filter(matches))
const tokens = computed(() => (transcript.value?.turns ?? []).reduce((sum, turn) => sum + turn.tokens, 0))
const title = computed(() => (transcript.value ? t('conversations.title', { name: transcript.value.name }) : t('conversations.session')))
const description = computed(() => {
  const value = transcript.value
  if (!value) return session.value
  const count = value.turns.length
  return [value.email, value.folder ?? t('report.unfiled'), t('count.turns', { n: n(count, 'integer') }, count), t('count.tokens', { n: compact(tokens.value) }, tokens.value), value.session].join(' · ')
})
const jump = (number: number) => document.getElementById(`turn-${number}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })

useCrumb(title)
</script>

<template>
  <Page :title="title" :description="description">
    <template #actions>
      <Button variant="ghost" size="sm" class="font-normal" as-child>
        <NuxtLink to="/admin/conversations">
          <ArrowLeft />
          {{ t('conversations.back') }}
        </NuxtLink>
      </Button>
    </template>

    <div class="grid items-start gap-4 lg:grid-cols-[18rem_minmax(0,1fr)]">
      <Panel :title="t('conversations.turns')" class="lg:sticky lg:top-4">
        <label class="relative block">
          <Search class="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input v-model="query" type="search" class="pl-8" :placeholder="t('conversations.search')" :aria-label="t('conversations.search')" />
        </label>
        <ol v-if="turns.length" class="-mx-2 mt-3 max-h-[60svh] space-y-0.5 overflow-y-auto">
          <li v-for="turn in turns" :key="turn.turn">
            <button type="button" class="flex w-full flex-col gap-0.5 rounded-md px-2 py-1.5 text-left transition-colors outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50" @click="jump(turn.turn)">
              <span class="text-xs text-muted-foreground">{{ t('conversations.turn', { n: turn.turn }) }} · {{ d(new Date(turn.started_at), 'clock') }}</span>
              <span class="truncate">{{ turn.prompt }}</span>
            </button>
          </li>
        </ol>
        <p v-else class="py-6 text-center text-muted-foreground">
          {{ query && transcript ? t('conversations.unmatched') : placeholder }}
        </p>
      </Panel>

      <div class="min-w-0 space-y-4">
        <Exchange v-for="turn in turns" :id="`turn-${turn.turn}`" :key="turn.turn" :session="session" :turn="turn" />
      </div>
    </div>
  </Page>
</template>
