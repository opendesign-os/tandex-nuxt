<script setup lang="ts">
import { User } from '@lucide/vue'
import { useI18n } from 'vue-i18n'
import { Avatar, AvatarFallback, AvatarImage } from '~/components/ui/avatar'

defineProps<{ src: string; name: string; active: boolean }>()

const { t } = useI18n()
</script>

<template>
  <span class="relative inline-flex shrink-0">
    <Avatar class="size-8 rounded-lg">
      <AvatarImage v-if="src" :src="src" :alt="name" class="object-cover" />
      <AvatarFallback class="rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
        <User class="size-4" />
      </AvatarFallback>
    </Avatar>
    <span v-if="active" :aria-label="t('support.active')" class="absolute -right-0.5 -bottom-0.5 size-2.5 rounded-full border-2 border-sidebar bg-amber-500" />
  </span>
</template>
