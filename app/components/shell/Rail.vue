<script setup lang="ts">
import { Bell, Command } from '@lucide/vue'
import { midnight, today } from '~/common'
import { Badge } from '~/components/ui/badge'
import { Button } from '~/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '~/components/ui/popover'
import { Tooltip, TooltipContent, TooltipTrigger } from '~/components/ui/tooltip'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import Logo from '../Logo.vue'
import { target, useArea, useAreas } from './menu'
import { useNotices } from './notices'

const emit = defineEmits<{ command: [] }>()

const { t, d } = useI18n()
const area = useArea()
const visible = useAreas()
const notices = useNotices()

const items = computed(() =>
  [
    ...notices.value.unread.items.map((share) => ({
      id: `share ${share.id}`,
      title: t('notice.shared', { name: share.name, week: d(midnight(share.week_start), 'day') }),
      time: share.created_at,
      link: { to: '/me/shares', query: { share: share.id } },
    })),
    ...notices.value.silent.items
      .filter((silence) => today(silence.detected_at))
      .map((silence) => ({ id: `silence ${silence.email}`, title: t('notice.silent', { name: silence.name }), time: silence.detected_at, link: { to: '/admin/silence' } })),
    ...notices.value.pending.items.map((deletion) => ({
      id: `deletion ${deletion.id}`,
      title: t('notice.deletion', { name: deletion.name }),
      time: deletion.requested_at,
      link: { to: '/admin/deletions' },
    })),
  ].sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime()),
)

const button = 'size-9 rounded-xl text-foreground/60 hover:bg-background hover:text-foreground'
</script>

<template>
  <nav class="flex w-14 shrink-0 flex-col items-center gap-2 py-3" :aria-label="t('shell.navigation')">
    <Tooltip v-for="entry in visible" :key="entry.key">
      <TooltipTrigger as-child>
        <Button
          variant="ghost"
          size="icon"
          as-child
          :class="[button, entry.key === area?.key && 'bg-primary/10 text-primary hover:bg-primary/10 hover:text-primary']"
        >
          <NuxtLink :to="target(entry.entries[0]!.link)" :aria-label="t(entry.label)" :aria-current="entry.key === area?.key ? 'true' : undefined">
            <component :is="entry.icon" />
          </NuxtLink>
        </Button>
      </TooltipTrigger>
      <TooltipContent side="right">
        {{ t(entry.label) }}
      </TooltipContent>
    </Tooltip>
    <div class="mt-auto flex flex-col items-center gap-2">
      <Tooltip>
        <TooltipTrigger as-child>
          <Button variant="ghost" size="icon" :class="button" :aria-label="t('shell.command')" @click="emit('command')">
            <Command />
          </Button>
        </TooltipTrigger>
        <TooltipContent side="right">
          {{ t('shell.command') }}
        </TooltipContent>
      </Tooltip>
      <Popover>
        <PopoverTrigger as-child>
          <Button variant="ghost" size="icon" class="relative" :class="button" :aria-label="t('shell.notifications')">
            <Bell />
            <span v-if="items.length" class="absolute top-2 right-2.5 size-1.5 rounded-full bg-bad ring-2 ring-background" aria-hidden="true" />
          </Button>
        </PopoverTrigger>
        <PopoverContent side="right" align="end" class="w-80 p-0">
          <div class="flex items-center gap-2 border-b px-4 py-3 font-semibold">
            {{ t('shell.notifications') }}
            <Badge v-if="items.length" variant="blue">
              {{ t('shell.count', { n: items.length }) }}
            </Badge>
          </div>
          <ul v-if="items.length" class="max-h-96 divide-y overflow-y-auto">
            <li v-for="item in items" :key="item.id">
              <NuxtLink :to="target(item.link)" class="block px-4 py-2.5 outline-none hover:bg-muted/60 focus-visible:bg-muted/60">
                <p class="truncate font-medium">
                  {{ item.title }}
                </p>
                <p class="truncate text-xs text-muted-foreground">
                  {{ d(new Date(item.time), 'time') }}
                </p>
              </NuxtLink>
            </li>
          </ul>
          <p v-else class="px-4 py-6 text-center text-muted-foreground">
            {{ t('ui.quiet') }}
          </p>
        </PopoverContent>
      </Popover>
      <NuxtLink to="/" class="mt-1 grid size-9 place-items-center rounded-xl bg-foreground text-background outline-none focus-visible:ring-3 focus-visible:ring-ring/50" aria-label="Tandem">
        <Logo class="size-6" />
      </NuxtLink>
    </div>
  </nav>
</template>
