<script setup lang="ts">
import { Building2, Languages, PanelLeftOpen, Search, Sparkles } from '@lucide/vue'
import { useI18n } from 'vue-i18n'
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from '~/components/ui/breadcrumb'
import { Button } from '~/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '~/components/ui/dropdown-menu'
import { Kbd } from '~/components/ui/kbd'
import { useSidebar } from '~/components/ui/sidebar'
import { useLanguage, useTenant } from '~/composables'
import { AccountMenu } from '../account'
import { target, useActions, useArea, useTrail } from './menu'

const emit = defineEmits<{ search: [] }>()

const { t } = useI18n()
const { language, languages } = useLanguage()
const { open, setOpen } = useSidebar()
const area = useArea()
const actions = useActions()
const trail = useTrail()
const tenant = useTenant()
</script>

<template>
  <header class="flex h-14 shrink-0 items-center gap-3 border-b px-5">
    <Button v-if="!open" variant="ghost" size="icon-sm" class="text-muted-foreground" :aria-label="t('shell.expand')" @click="setOpen(true)">
      <PanelLeftOpen />
    </Button>
    <Breadcrumb v-if="area">
      <BreadcrumbList class="flex-nowrap text-[13px]">
        <BreadcrumbItem>
          <BreadcrumbLink as-child>
            <NuxtLink :to="target(area.entries[0]!.link)" class="flex items-center gap-1.5 text-muted-foreground/80">
              <component :is="area.icon" class="size-3.5" />
              {{ t(area.label) }}
            </NuxtLink>
          </BreadcrumbLink>
        </BreadcrumbItem>
        <template v-for="(item, index) in trail" :key="item.id">
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage v-if="index === trail.length - 1" class="rounded-md bg-muted px-2 py-1 font-medium">
              {{ item.label }}
            </BreadcrumbPage>
            <BreadcrumbLink v-else as-child>
              <NuxtLink :to="item.to" class="text-muted-foreground/80">
                {{ item.label }}
              </NuxtLink>
            </BreadcrumbLink>
          </BreadcrumbItem>
        </template>
      </BreadcrumbList>
    </Breadcrumb>
    <button
      type="button"
      class="ml-3 flex h-8 w-52 items-center gap-2 rounded-lg border border-input px-2.5 text-[13px] text-muted-foreground transition-colors outline-none hover:bg-muted/60 focus-visible:ring-3 focus-visible:ring-ring/50"
      @click="emit('search')"
    >
      <Search class="size-3.5" aria-hidden="true" />
      {{ t('shell.search') }}
      <Kbd class="ml-auto bg-transparent">⌘+K</Kbd>
    </button>
    <div class="ml-auto flex items-center gap-1.5">
      <span v-if="tenant" class="flex max-w-56 items-center gap-1.5 px-2 text-[13px] text-muted-foreground">
        <Building2 class="size-4 shrink-0" />
        <span class="truncate">{{ tenant }}</span>
      </span>
      <DropdownMenu>
        <DropdownMenuTrigger as-child>
          <Button variant="ghost" size="icon-sm" :aria-label="t('shell.language')">
            <Languages />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" class="w-40">
          <DropdownMenuLabel class="text-xs font-normal text-muted-foreground">
            {{ t('shell.language') }}
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuRadioGroup v-model="language">
            <DropdownMenuRadioItem v-for="item in languages" :key="item.value" :value="item.value">
              {{ item.label }}
            </DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      <AccountMenu />
      <DropdownMenu v-if="actions.length">
        <DropdownMenuTrigger as-child>
          <Button size="icon-sm" class="bg-foreground bg-none text-background hover:bg-foreground/90" :aria-label="t('shell.assistant')">
            <Sparkles />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" class="w-56">
          <DropdownMenuLabel>{{ t('shell.assistant') }}</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem v-for="item in actions" :key="item.label" as-child>
            <NuxtLink :to="target(item.link)">
              <component :is="item.icon" />
              {{ item.title }}
            </NuxtLink>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  </header>
</template>
