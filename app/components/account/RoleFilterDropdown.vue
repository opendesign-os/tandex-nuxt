<script setup lang="ts">
import { Check, Users } from '@lucide/vue'
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '~/components/ui/command'
import { Popover, PopoverContent, PopoverTrigger } from '~/components/ui/popover'
import ComboTrigger from './ComboTrigger.vue'

defineProps<{ options: string[]; selected: string[] }>()
const emit = defineEmits<{ toggle: [role: string]; clear: [] }>()

const { t } = useI18n()
const open = ref(false)
</script>

<template>
  <Popover v-model:open="open" modal>
    <PopoverTrigger as-child>
      <ComboTrigger :icon="Users" :label="t('support.filter')" :value="selected.length ? selected.join(', ') : t('support.everyone')" capitalize class="self-start" />
    </PopoverTrigger>
    <PopoverContent align="start" class="w-56 p-0">
      <Command>
        <CommandInput :placeholder="t('support.roles')" class="h-9" />
        <CommandList>
          <CommandEmpty>{{ t('support.norole') }}</CommandEmpty>
          <CommandGroup>
            <CommandItem value="all" @select="emit('clear')">
              <Check :class="['size-4', selected.length ? 'opacity-0' : 'opacity-100']" />
              {{ t('support.everyone') }}
            </CommandItem>
            <CommandItem v-for="role in options" :key="role" :value="role" @select="emit('toggle', role)">
              <Check :class="['size-4', selected.includes(role) ? 'opacity-100' : 'opacity-0']" />
              <span class="capitalize">{{ role }}</span>
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </Command>
    </PopoverContent>
  </Popover>
</template>
