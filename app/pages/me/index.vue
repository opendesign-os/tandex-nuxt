<script setup lang="ts">
import { Page, Range, Usage } from '~/components'
import { useGetMyReport } from '~/queries/api'
import { useI18n } from 'vue-i18n'
import { RangeSearch } from '~/models'
import { useSearch } from '~/composables'

definePageMeta({ title: 'shell.pages.me.report' })

const { search, navigate } = useSearch(RangeSearch)

const { t } = useI18n()

const { data: report } = useGetMyReport(() => ({ range: search.value.range }))
</script>

<template>
  <Page :title="t('shell.pages.me.report')" :description="t('report.description')">
    <template #filters>
      <Range :model-value="search.range" :span="report?.range" @update:model-value="(range) => navigate({ search: { range }, replace: true })" />
    </template>

    <Usage :range="search.range" />
  </Page>
</template>
