<script setup lang="ts">
import type { SupportAccess } from '~/composables'
import { ShieldCheck, Tag, UserRound } from '@lucide/vue'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { Button } from '~/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '~/components/ui/dialog'
import RoleFilterDropdown from './RoleFilterDropdown.vue'
import RolePicker from './RolePicker.vue'
import SelectionTable from './SelectionTable.vue'
import TenantDropdown from './TenantDropdown.vue'

const props = defineProps<{ support: SupportAccess }>()

const { t } = useI18n()

const modes = computed(() =>
  [
    { kind: 'tenant' as const, icon: ShieldCheck },
    { kind: 'role' as const, icon: Tag },
    { kind: 'user' as const, icon: UserRound },
  ].filter((mode) => props.support.kinds.includes(mode.kind)),
)

function toggle(open: boolean) {
  props.support.setOpen(open)
  if (!open) props.support.setError('')
}

function page(value: number) {
  if (props.support.selectedTenant) void props.support.fetchUsers({ tenantId: props.support.selectedTenant.id, page: value, search: props.support.userSearch })
}
</script>

<template>
  <Dialog :open="support.open" @update:open="toggle">
    <DialogContent class="sm:max-w-xl">
      <DialogHeader>
        <DialogTitle>{{ t('support.title') }}</DialogTitle>
        <DialogDescription>{{ t('support.description') }}</DialogDescription>
      </DialogHeader>
      <div class="flex flex-col gap-3">
        <TenantDropdown :tenants="support.tenants" :recents="support.recentTenants" :loading="support.tenantsLoading" :selected="support.selectedTenant" @select="support.setSelectedTenant" />
        <div>
          <div class="mb-1.5 text-xs font-medium text-muted-foreground">
            {{ t('support.heading') }}
          </div>
          <div role="radiogroup" :class="['grid gap-2', support.kinds.length === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2']">
            <button
              v-for="mode in modes"
              :key="mode.kind"
              type="button"
              role="radio"
              :aria-checked="support.kind === mode.kind"
              :class="['flex flex-col items-start gap-1 rounded-lg border p-2.5 text-left transition-colors', support.kind === mode.kind ? 'border-primary bg-primary/5' : 'border-border hover:bg-muted/60']"
              @click="support.setKind(mode.kind)"
            >
              <span :class="['flex items-center gap-1.5 text-sm font-medium', support.kind === mode.kind ? 'text-primary' : 'text-foreground']">
                <component :is="mode.icon" class="size-4" />
                {{ t(`support.modes.${mode.kind}`) }}
              </span>
              <span class="text-xs leading-snug text-muted-foreground">{{ t(`support.modes.${mode.kind}Hint`) }}</span>
            </button>
          </div>
        </div>
        <RolePicker
          v-if="support.kind === 'role'"
          :roles="support.roles"
          :loading="support.rolesLoading"
          :selected="support.selectedRole"
          :disabled="!support.selectedTenant"
          @select="support.setSelectedRole"
        />
        <template v-if="support.kind === 'user'">
          <div v-if="support.selectedTenant" class="flex flex-col gap-2">
            <RoleFilterDropdown :options="support.availableRoles" :selected="support.roleFilter" @toggle="support.toggleRole" @clear="support.clearRoles()" />
            <SelectionTable :state="support.userState" :search="support.userSearch" :selected="support.selectedUser" @search="support.searchUsers" @select="support.setSelectedUser" @page="page" />
          </div>
          <div v-else class="flex h-24 items-center justify-center rounded-md border border-dashed text-sm text-muted-foreground">
            {{ t('support.first') }}
          </div>
        </template>
        <p class="text-xs text-muted-foreground">
          {{ t('support.footer') }}
        </p>
      </div>
      <div v-if="support.error || support.originExpired" class="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
        {{ support.error || t('support.expired') }}
      </div>
      <DialogFooter>
        <Button v-if="support.originExpired && support.session" variant="outline" class="sm:mr-auto" @click="support.exit()">
          {{ t('support.exit') }}
        </Button>
        <Button variant="outline" @click="toggle(false)">
          {{ t('support.cancel') }}
        </Button>
        <Button :disabled="!support.canConfirm" @click="support.confirm()">
          {{ support.busy ? t('support.entering') : support.confirmLabel }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
