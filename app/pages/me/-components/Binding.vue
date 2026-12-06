<script setup lang="ts">
import { Copy, ExternalLink } from '@lucide/vue'
import { useCopy } from '~/composables'
import { Button } from '~/components/ui/button'
import { Stepper, StepperDescription, StepperIndicator, StepperItem, StepperSeparator, StepperTitle } from '~/components/ui/stepper'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
const copy = useCopy()

const steps = ['open', 'approve', 'use'] as const
const command = `/tandem-login ${new URL(useRuntimeConfig().app.baseURL, useRequestURL().origin).href.replace(/\/$/, '')}`
</script>

<template>
  <Stepper :model-value="1" orientation="vertical" class="flex-col gap-0">
    <StepperItem v-for="(step, index) in steps" :key="step" :step="index + 1" class="relative items-start gap-4 pb-7 last:pb-0">
      <StepperSeparator v-if="index < steps.length - 1" class="absolute top-10 bottom-2 left-4 w-px -translate-x-1/2 bg-border" />
      <StepperIndicator class="size-8 shrink-0 border bg-card text-[13px] font-semibold text-muted-foreground group-data-[state=active]:border-primary">
        {{ index + 1 }}
      </StepperIndicator>
      <div class="flex min-w-0 flex-1 flex-col gap-1 pt-1">
        <StepperTitle class="text-sm font-semibold whitespace-normal">
          {{ t(`plugin.steps.${step}.title`) }}
        </StepperTitle>
        <StepperDescription class="text-[13px]">
          {{ t(`plugin.steps.${step}.detail`) }}
        </StepperDescription>
        <div v-if="step === 'open'" class="mt-2 flex w-fit max-w-full items-center gap-1 rounded-md border bg-muted/60 py-1 pr-1 pl-3">
          <code class="min-w-0 font-mono text-[13px] break-all">{{ command }}</code>
          <Button variant="ghost" size="icon-xs" :aria-label="t('plugin.command')" @click="copy(command)">
            <Copy />
          </Button>
        </div>
        <Button v-else-if="step === 'approve'" variant="outline" size="sm" class="mt-2 w-fit" as-child>
          <NuxtLink to="/device">
            <ExternalLink />
            {{ t('plugin.open') }}
          </NuxtLink>
        </Button>
      </div>
    </StepperItem>
  </Stepper>
</template>
