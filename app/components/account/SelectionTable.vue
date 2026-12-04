<script setup lang="ts">
import type { PaginatedState, UserItem } from '~/utils'
import { Check, ChevronLeft, ChevronRight, Search } from '@lucide/vue'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { Input } from '~/components/ui/input'
import { Pagination, PaginationContent, PaginationEllipsis, PaginationItem, PaginationNext, PaginationPrevious } from '~/components/ui/pagination'

const props = defineProps<{ state: PaginatedState<UserItem>; search: string; selected: UserItem | null }>()
const emit = defineEmits<{ search: [value: string]; select: [user: UserItem]; page: [page: number] }>()

const { t } = useI18n()
const pageCount = computed(() => Math.max(1, Math.ceil(props.state.total / props.state.pageSize)))
const grid = 'grid grid-cols-[minmax(0,1.4fr)_minmax(0,1.6fr)_100px]'
</script>

<template>
  <div class="flex flex-col gap-2">
    <div class="relative">
      <Search class="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input class="pl-8" :placeholder="t('support.people')" :model-value="search" @update:model-value="(value) => emit('search', String(value))" />
    </div>
    <div class="relative overflow-hidden rounded-md border">
      <div class="h-60 overflow-y-auto">
        <div :class="[grid, 'sticky top-0 z-10 border-b bg-muted/40 px-3 py-1.5 text-left text-xs font-medium text-muted-foreground']">
          <span>{{ t('support.name') }}</span>
          <span>{{ t('support.email') }}</span>
          <span>{{ t('support.role') }}</span>
        </div>
        <div v-if="state.loading" class="flex h-48 items-center justify-center text-sm text-muted-foreground">
          <div class="flex items-center gap-2 rounded-full border border-primary/20 bg-background px-3 py-1.5 shadow-sm">
            <div class="size-3.5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
            <span class="text-xs font-medium text-foreground">{{ t('support.searching') }}</span>
          </div>
        </div>
        <div v-else-if="!state.items.length" class="flex h-48 items-center justify-center text-sm text-muted-foreground">
          {{ t('support.nobody') }}
        </div>
        <template v-else>
          <button
            v-for="user in state.items"
            :key="user.id"
            type="button"
            :class="[grid, 'w-full items-center px-3 py-2 text-left text-sm transition-colors hover:bg-accent', selected?.id === user.id && 'bg-accent font-medium']"
            @click="emit('select', user)"
          >
            <span class="flex min-w-0 items-center gap-1 pr-2">
              <span class="min-w-0 truncate">{{ user.displayName }}</span>
              <Check v-if="selected?.id === user.id" class="size-3.5 shrink-0 text-primary" />
            </span>
            <span class="truncate pr-2 text-sm text-muted-foreground">{{ user.email ? user.email.toLowerCase() : '—' }}</span>
            <span class="flex flex-wrap gap-1 pr-1">
              <span v-if="!user.roles.length" class="text-xs text-muted-foreground">—</span>
              <span v-for="role in user.roles" :key="role" class="rounded-full border border-border bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground capitalize">{{ role }}</span>
            </span>
          </button>
        </template>
      </div>
      <div v-if="pageCount > 1" class="flex justify-end border-t px-3 py-2">
        <Pagination v-slot="{ page }" :page="state.page" :total="state.total" :items-per-page="state.pageSize" :sibling-count="1" show-edges class="mx-0 w-auto" @update:page="(value) => emit('page', value)">
          <PaginationContent v-slot="{ items }">
            <PaginationPrevious :aria-label="t('support.previous')">
              <ChevronLeft />
            </PaginationPrevious>
            <template v-for="(entry, index) in items" :key="index">
              <PaginationItem v-if="entry.type === 'page'" :value="entry.value" :is-active="entry.value === page">
                {{ entry.value }}
              </PaginationItem>
              <PaginationEllipsis v-else :index="index" />
            </template>
            <PaginationNext :aria-label="t('support.next')">
              <ChevronRight />
            </PaginationNext>
          </PaginationContent>
        </Pagination>
      </div>
    </div>
  </div>
</template>
