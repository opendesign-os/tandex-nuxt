<script setup lang="ts">
import type { Component } from 'vue'
import { ChevronsUpDown } from '@lucide/vue'
import { Button } from '~/components/ui/button'

defineProps<{ icon: Component; label: string; value: string; capitalize?: boolean }>()
</script>

<template>
  <Button type="button" variant="outline" role="combobox" class="h-9 justify-between gap-2 font-normal hover:bg-background">
    <span class="flex items-center gap-1.5">
      <component :is="icon" class="size-4 text-muted-foreground" />
      <span class="text-muted-foreground">{{ label }}</span>
      <span class="text-border">|</span>
      <span :class="['max-w-64 truncate font-medium text-foreground', capitalize && 'capitalize']">{{ value }}</span>
    </span>
    <ChevronsUpDown class="size-4 shrink-0 opacity-50" />
  </Button>
</template>
