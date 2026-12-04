<script setup lang="ts">
import { ArrowLeft } from '@lucide/vue'
import { Page, Range, Usage, useCrumb } from '~/components'
import { useGetOrgMemberReport, useListOrgMembers } from '~/queries/api'
import { Badge } from '~/components/ui/badge'
import { Button } from '~/components/ui/button'
import { useRoute } from '#imports'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useNames, location, useSearch } from '~/composables'
import { ScopeSearch } from '~/models'

definePageMeta({ title: 'shell.pages.org.members' })

const { search, navigate } = useSearch(ScopeSearch)
const route = useRoute()
const id = computed(() => String(route.params.member))

const { t } = useI18n()
const { trail, scope } = useNames()

const { data } = useListOrgMembers(() => ({ scope: search.value.scope || undefined, range: search.value.range, limit: 1 }))
const { data: report } = useGetOrgMemberReport(() => id.value, () => ({ scope: search.value.scope || undefined, range: search.value.range }))

const member = computed(() => report.value?.member)
const title = computed(() => member.value?.name ?? id.value)
const current = computed(() => search.value.scope || data.value?.scope)

useCrumb(title)
</script>

<template>
  <Page :title="title" :description="member ? `${trail(member.unit)} · ${member.email}` : ''">
    <template #actions>
      <Badge variant="gray" v-if="current">
        {{ t('person.within', { scope: scope(current) }) }}
      </Badge>
      <Badge variant="gray">{{ t('person.readonly') }}</Badge>
      <Button variant="ghost" size="sm" class="font-normal" as-child>
        <NuxtLink :to="location('/org/members', { scope: search.scope, range: search.range })">
          <ArrowLeft />
          {{ t('person.back') }}
        </NuxtLink>
      </Button>
    </template>

    <template #filters>
      <Range :model-value="search.range" :span="report?.range" @update:model-value="(range) => navigate({ search: (previous) => ({ ...previous, range }), replace: true })" />
    </template>

    <Usage :key="id" :range="search.range" :member="id" :scope="search.scope || undefined" />
  </Page>
</template>
