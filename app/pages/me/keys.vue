<script setup lang="ts">
import { Plus } from '@lucide/vue'
import { Page, Panel, KeyDialog, Keys } from '~/components'
import { useRevokeMyKey } from '~/queries/api'
import { Button } from '~/components/ui/button'
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'

definePageMeta({ title: 'shell.pages.me.keys' })

const { t } = useI18n()

const { mutate: revoke } = useRevokeMyKey()

const creating = ref(false)
</script>

<template>
  <Page :title="t('shell.pages.me.keys')" :description="t('keys.about.user')">
    <template #actions>
      <Button size="sm" @click="creating = true">
        <Plus />
        {{ t('keys.create') }}
      </Button>
    </template>

    <Panel :title="t('keys.list')" flush>
      <Keys level="user" :placeholder="t('keys.empty')" @revoke="(key) => revoke({ id: key.id })" />
    </Panel>
    <KeyDialog v-model:open="creating" level="user" />
  </Page>
</template>
