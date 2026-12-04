<script setup lang="ts">
import type { Span } from '~/models/api'
import { midnight } from '~/common'
import { useOptions } from '~/composables'
import { GetMyReportParams } from '~/models/api'
import { ToggleGroup, ToggleGroupItem } from '~/components/ui/toggle-group'
import { useI18n } from 'vue-i18n'

withDefaults(defineProps<{ span?: Span }>(), { span: undefined })

const model = defineModel<NonNullable<GetMyReportParams['range']>>({ required: true })

const { t, d } = useI18n()

const options = useOptions('range', GetMyReportParams.shape.range.unwrap().options)
</script>

<template>
  <ToggleGroup type="single" variant="segment" :spacing="1" :model-value="model" :aria-label="t('term.range')" @update:model-value="(value) => value && (model = value as typeof model)">
    <ToggleGroupItem v-for="option in options" :key="option.value" :value="option.value">
      {{ option.label }}
    </ToggleGroupItem>
  </ToggleGroup>
  <span v-if="span" class="text-xs text-muted-foreground tabular-nums">{{ d(midnight(span.from), 'day') }} – {{ d(midnight(span.to), 'day') }}</span>
</template>
