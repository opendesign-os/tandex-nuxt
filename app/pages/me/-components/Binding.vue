<script setup lang="ts">
import { Check, Copy, ExternalLink } from '@lucide/vue'
import { useCopy } from '~/composables'
import { Button } from '~/components/ui/button'
import { Stepper, StepperDescription, StepperIndicator, StepperItem, StepperSeparator, StepperTitle } from '~/components/ui/stepper'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
const copy = useCopy()

const steps = ['run', 'confirm', 'restart'] as const
const command = '/tandem-login'
</script>

<template>
  <Stepper :model-value="1" orientation="vertical" class="flex-col gap-0">
    <StepperItem v-for="(step, index) in steps" :key="step" v-slot="{ state }" :step="index + 1" class="relative items-start gap-4 pb-7 last:pb-0">
      <StepperSeparator v-if="index < steps.length - 1" class="absolute top-10 bottom-2 left-4 w-px -translate-x-1/2 bg-border group-data-[state=completed]:bg-primary/40" />
      <StepperIndicator class="size-8 shrink-0 border bg-card text-[13px] font-semibold text-muted-foreground group-data-[state=active]:border-primary group-data-[state=completed]:border-primary/40 group-data-[state=completed]:bg-primary/10 group-data-[state=completed]:text-primary">
        <Check v-if="state === 'completed'" class="size-4" />
        <template v-else>
          {{ index + 1 }}
        </template>
      </StepperIndicator>
      <div class="flex min-w-0 flex-1 flex-col gap-1 pt-1">
        <StepperTitle class="text-sm font-semibold whitespace-normal">
          {{ t(`plugin.steps.${step}.title`) }}
        </StepperTitle>
        <StepperDescription class="text-[13px]">
          {{ t(`plugin.steps.${step}.detail`) }}
        </StepperDescription>
        <div v-if="step === 'run'" class="mt-2 flex w-fit items-center gap-1 rounded-md border bg-muted/60 py-1 pr-1 pl-3">
          <code class="font-mono text-[13px]">{{ command }}</code>
          <Button variant="ghost" size="icon-xs" :aria-label="t('plugin.command')" @click="copy(command)">
            <Copy />
          </Button>
        </div>
        <Button v-else-if="step === 'confirm'" variant="outline" size="sm" class="mt-2 w-fit" as-child>
          <NuxtLink to="/device">
            <ExternalLink />
            {{ t('plugin.open') }}
          </NuxtLink>
        </Button>
      </div>
    </StepperItem>
  </Stepper>
</template>
