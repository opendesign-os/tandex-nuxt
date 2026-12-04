<script setup lang="ts">
import type { SupportNoticeData } from '~/composables'
import { Clock, X } from '@lucide/vue'
import { useI18n } from 'vue-i18n'
import { Button } from '~/components/ui/button'

defineProps<{ notice: SupportNoticeData | null }>()
const emit = defineEmits<{ dismiss: [] }>()

const { t } = useI18n()
</script>

<template>
  <div
    v-if="notice"
    role="status"
    class="fixed right-4 bottom-4 z-60 flex w-[min(360px,calc(100vw-2rem))] items-start gap-3 rounded-xl border border-amber-500/30 bg-popover p-3 text-sm text-popover-foreground shadow-xl"
  >
    <Clock class="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" />
    <div class="min-w-0 flex-1">
      <p class="leading-snug">
        {{ notice.message }}
      </p>
      <Button v-if="notice.action" size="sm" variant="outline" class="mt-2 h-7" @click="notice.action.onClick">
        {{ notice.action.label }}
      </Button>
    </div>
    <button type="button" :aria-label="t('support.dismiss')" class="-m-1 rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground" @click="emit('dismiss')">
      <X class="size-3.5" />
    </button>
  </div>
</template>
