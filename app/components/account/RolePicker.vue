<script setup lang="ts">
import type { RoleItem } from '~/utils'
import { Check, Tag } from '@lucide/vue'
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '~/components/ui/command'
import { Popover, PopoverContent, PopoverTrigger } from '~/components/ui/popover'
import ComboTrigger from './ComboTrigger.vue'

defineProps<{ roles: RoleItem[]; loading: boolean; selected: string | null; disabled?: boolean }>()
const emit = defineEmits<{ select: [role: string] }>()

const { t } = useI18n()
const open = ref(false)
const search = ref('')

function pick(role: string) {
  emit('select', role)
  open.value = false
}
</script>

<template>
  <Popover v-model:open="open" modal>
    <PopoverTrigger as-child>
      <ComboTrigger :icon="Tag" :label="t('support.role')" :value="selected ?? (loading ? t('support.loading') : t('support.pick'))" capitalize :disabled="disabled" class="w-full sm:w-auto" />
    </PopoverTrigger>
    <PopoverContent align="start" class="w-72 p-0">
      <Command>
        <CommandInput :placeholder="t('support.roles')" class="h-9" @update:model-value="(value: unknown) => (search = String(value))" />
        <CommandList>
          <CommandEmpty>{{ loading ? t('support.loading') : t('support.norole') }}</CommandEmpty>
          <p v-if="!search && !roles.length" class="py-6 text-center text-sm">
            {{ loading ? t('support.loading') : t('support.norole') }}
          </p>
          <CommandGroup>
            <CommandItem v-for="role in roles" :key="role.id" :value="role.id" @select="pick(role.name)">
              <Check :class="['size-4 shrink-0', selected === role.name ? 'opacity-100' : 'opacity-0']" />
              <span class="flex min-w-0 flex-col">
                <span class="capitalize">{{ role.name }}</span>
                <span v-if="role.description" class="truncate text-xs text-muted-foreground">{{ role.description }}</span>
              </span>
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </Command>
    </PopoverContent>
  </Popover>
</template>
