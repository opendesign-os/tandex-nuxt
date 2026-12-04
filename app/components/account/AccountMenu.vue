<script setup lang="ts">
import { ArrowLeftRight, Building2, LogOut, SunMoon, Undo2, VenetianMask } from '@lucide/vue'
import { computed, defineAsyncComponent } from 'vue'
import { useI18n } from 'vue-i18n'
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '~/components/ui/dropdown-menu'
import { useLogout, useSupportAccess, useUser } from '~/composables'
import { formatRemaining, sessionIdentityLabel } from '~/utils'
import SupportNotice from './SupportNotice.vue'
import ThemeSegmented from './ThemeSegmented.vue'
import UserAvatar from './UserAvatar.vue'

const SwitchTenantDialog = defineAsyncComponent(() => import('./SwitchTenantDialog.vue'))

const { t } = useI18n()
const user = useUser()
const { handleLogout } = useLogout()
const support = useSupportAccess()

const displayName = computed(() => user.value.name || t('shell.user'))
const displaySubtitle = computed(() => user.value.email.trim())
const actingAs = computed(() => sessionIdentityLabel(t, support.session))
const sessionTenant = computed(() => support.session?.tenantName || user.value.tenantName)
const remaining = computed(() => (support.remainingMs === null ? '' : t('support.left', { time: formatRemaining(t, support.remainingMs) })))
const pill = computed(() => [t('support.acting', { name: actingAs.value }), sessionTenant.value, remaining.value].filter(Boolean).join(' · '))
</script>

<template>
  <DropdownMenu>
    <DropdownMenuTrigger as-child>
      <button
        type="button"
        class="rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        :title="support.session ? t('support.acting', { name: actingAs }) : t('shell.account')"
        :aria-label="t('shell.account')"
      >
        <UserAvatar :src="user.avatar" :name="displayName" :active="!!support.session" />
      </button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end" :side-offset="8" class="w-72 rounded-xl bg-popover p-0 shadow-xl">
      <div class="flex items-start gap-3 px-3 py-3">
        <UserAvatar :src="user.avatar" :name="displayName" :active="!!support.session" />
        <div class="min-w-0 flex-1">
          <div class="truncate text-sm font-semibold text-popover-foreground">
            {{ displayName }}
          </div>
          <div v-if="displaySubtitle" class="truncate text-xs text-muted-foreground">
            {{ displaySubtitle }}
          </div>
          <template v-if="support.session">
            <div class="mt-1 inline-flex max-w-full items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-medium text-amber-600 dark:text-amber-400">
              <VenetianMask class="size-3 shrink-0" />
              <span class="truncate">{{ pill }}</span>
            </div>
            <div class="mt-1 text-[11px] leading-snug text-muted-foreground">
              {{ t('support.real', { name: support.realIdentity?.name || t('shell.you') }) }}
            </div>
          </template>
          <div v-else-if="user.tenantName" class="mt-1 inline-flex max-w-full items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
            <Building2 class="size-3 shrink-0" />
            <span class="truncate">{{ user.tenantName }}</span>
          </div>
        </div>
      </div>
      <DropdownMenuSeparator class="m-0" />
      <DropdownMenuGroup class="p-1">
        <div class="flex min-h-9 items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-sm text-popover-foreground">
          <span class="flex items-center gap-2">
            <SunMoon class="size-4 text-muted-foreground" />
            {{ t('shell.appearance') }}
          </span>
          <ThemeSegmented />
        </div>
      </DropdownMenuGroup>
      <DropdownMenuSeparator class="m-0" />
      <DropdownMenuGroup class="p-1">
        <DropdownMenuItem
          v-if="support.session"
          class="min-h-9 rounded-lg px-2.5 py-2 text-amber-600 focus:text-amber-600 dark:text-amber-400 dark:focus:text-amber-400"
          @select="support.exit()"
        >
          <Undo2 class="size-4" />
          {{ t('support.exit') }}
        </DropdownMenuItem>
        <DropdownMenuItem v-if="support.canSwitch" class="min-h-9 rounded-lg px-2.5 py-2" @select="support.setOpen(true)">
          <ArrowLeftRight class="size-4" />
          {{ t('support.switch') }}
        </DropdownMenuItem>
        <DropdownMenuItem class="min-h-9 rounded-lg px-2.5 py-2" @select="handleLogout()">
          <LogOut class="size-4" />
          {{ t('shell.logout') }}
        </DropdownMenuItem>
      </DropdownMenuGroup>
    </DropdownMenuContent>
  </DropdownMenu>
  <SwitchTenantDialog v-if="support.canSwitch" :support="support" />
  <SupportNotice :notice="support.notice" @dismiss="support.dismissNotice()" />
</template>
