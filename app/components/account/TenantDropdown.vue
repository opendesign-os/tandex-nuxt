<script setup lang="ts">
import type { TenantItem } from '~/utils'
import { Building2, Check } from '@lucide/vue'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandSeparator } from '~/components/ui/command'
import { Popover, PopoverContent, PopoverTrigger } from '~/components/ui/popover'
import { formatOnboardDate } from '~/utils'
import ComboTrigger from './ComboTrigger.vue'

const props = defineProps<{ tenants: TenantItem[]; recents: TenantItem[]; loading: boolean; selected: TenantItem | null }>()
const emit = defineEmits<{ select: [tenant: TenantItem] }>()

const { t } = useI18n()
const open = ref(false)
const search = ref('')

const showRecent = computed(() => props.recents.length > 0 && !search.value.trim())
const groups = computed(() => [
  ...(showRecent.value ? [{ key: 'recent', heading: t('support.recent'), tenants: props.recents }] : []),
  { key: 'all', heading: showRecent.value ? t('support.all') : undefined, tenants: props.tenants },
])

function toggle(value: boolean) {
  open.value = value
  if (!value) search.value = ''
}

function pick(tenant: TenantItem) {
  emit('select', tenant)
  toggle(false)
}
</script>

<template>
  <Popover :open="open" modal @update:open="toggle">
    <PopoverTrigger as-child>
      <ComboTrigger :icon="Building2" :label="t('support.tenant')" :value="selected?.name ?? (loading ? t('support.loading') : t('support.select'))" class="w-full sm:w-auto" />
    </PopoverTrigger>
    <PopoverContent align="start" class="w-[26rem] max-w-[calc(100vw-2rem)] p-0">
      <Command>
        <CommandInput :placeholder="t('support.search')" class="h-9" @update:model-value="(value: unknown) => (search = String(value))" />
        <CommandList>
          <CommandEmpty>{{ loading ? t('support.loading') : t('support.empty') }}</CommandEmpty>
          <p v-if="!search && !tenants.length" class="py-6 text-center text-sm">
            {{ loading ? t('support.loading') : t('support.empty') }}
          </p>
          <template v-for="(group, index) in groups" :key="group.key">
            <CommandSeparator v-if="index" />
            <CommandGroup :heading="group.heading">
              <CommandItem v-for="tenant in group.tenants" :key="`${group.key} ${tenant.id}`" :value="`${group.key} ${tenant.id}`" class="items-start" @select="pick(tenant)">
                <Check :class="['mt-0.5 size-4 shrink-0', selected?.id === tenant.id ? 'opacity-100' : 'opacity-0']" />
                <span class="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span class="flex items-center gap-2">
                    <span class="min-w-0 truncate">{{ tenant.name }}</span>
                    <span v-if="typeof tenant.userCount === 'number'" class="ml-auto shrink-0 rounded-full border border-border bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground tabular-nums">
                      {{ t('support.users', tenant.userCount) }}
                    </span>
                  </span>
                  <span class="flex min-w-0 items-center gap-1.5 font-mono text-[11px] text-muted-foreground">
                    <span class="truncate">{{ tenant.id }}</span>
                    <template v-if="tenant.createdAt">
                      <span aria-hidden="true">·</span>
                      <span class="shrink-0">{{ t('support.registered', { date: formatOnboardDate(tenant.createdAt) }) }}</span>
                    </template>
                  </span>
                </span>
              </CommandItem>
            </CommandGroup>
          </template>
        </CommandList>
      </Command>
    </PopoverContent>
  </Popover>
</template>
