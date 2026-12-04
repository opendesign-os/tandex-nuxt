<script setup lang="ts">
import type { Theme } from '~/composables'
import { Monitor, Moon, Sun } from '@lucide/vue'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { ToggleGroup, ToggleGroupItem } from '~/components/ui/toggle-group'
import { useTheme } from '~/composables'

const { t } = useI18n()
const { theme } = useTheme()

const options = computed(() =>
  [
    { value: 'light' as const, icon: Sun },
    { value: 'dark' as const, icon: Moon },
    { value: 'system' as const, icon: Monitor },
  ].map((option) => ({ ...option, label: t(`shell.theme.${option.value}`) })),
)
</script>

<template>
  <ToggleGroup type="single" :model-value="theme" :aria-label="t('shell.appearance')" class="gap-0.5 rounded-lg bg-muted p-0.5" @update:model-value="(value) => value && (theme = value as Theme)">
    <ToggleGroupItem
      v-for="option in options"
      :key="option.value"
      :value="option.value"
      :aria-label="option.label"
      :title="option.label"
      class="size-7 min-w-0 rounded-md px-0 text-muted-foreground data-[state=on]:bg-background data-[state=on]:text-foreground data-[state=on]:shadow-sm"
    >
      <component :is="option.icon" class="size-4" />
    </ToggleGroupItem>
  </ToggleGroup>
</template>
