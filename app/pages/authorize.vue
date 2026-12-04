<script setup lang="ts">
import { Link2, LoaderCircle } from '@lucide/vue'
import { computed, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { Page } from '~/components'
import { Alert, AlertDescription } from '~/components/ui/alert'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '~/components/ui/card'
import { AuthorizeSearch } from '~/models'
import { AuthorizationInput } from '~/models/api'
import { code, status } from '~/queries'
import { useCreateAuthorization, useGetMe } from '~/queries/api'
import { useRoute } from '#imports'

definePageMeta({ title: 'authorize.title' })

const loopbacks = ['127.0.0.1', '[::1]', 'localhost']

const { t } = useI18n()
const search = AuthorizeSearch.parse(useRoute().query)
const { data: me } = useGetMe()

const authorization = useCreateAuthorization({
  mutation: { meta: { quiet: true, invalidate: false }, onSuccess: (callback) => window.location.replace(callback.location) },
})

const request = AuthorizationInput.safeParse({ ...search, state: search.state || undefined })
const target = request.success ? URL.parse(request.data.redirect_uri) : null
const loopback = !!target && target.protocol === 'http:' && !target.username && !target.password && !target.hash && loopbacks.includes(target.hostname)

onMounted(() => {
  if (request.success && loopback) authorization.mutate({ data: request.data })
})

const failure = computed(() => {
  if (!request.success) return t('authorize.invalid')
  if (!loopback) return t('authorize.loopback')
  const error = authorization.error.value
  if (!error) return ''
  if (code(error) === 'impersonation') return t('authorize.impersonation')
  return status(error) === 400 ? t('authorize.invalid') : t(`error.${code(error)}`)
})
</script>

<template>
  <Page :title="t('authorize.title')">
    <Card class="mx-auto w-full max-w-md">
      <CardHeader>
        <div class="mb-2 grid size-10 place-items-center rounded-lg bg-primary/10 text-primary">
          <Link2 class="size-5" />
        </div>
        <CardTitle>{{ t('authorize.title') }}</CardTitle>
        <CardDescription>{{ t('authorize.description') }}</CardDescription>
      </CardHeader>
      <CardContent class="flex flex-col gap-4">
        <dl class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
          <dt class="text-muted-foreground">{{ t('authorize.client') }}</dt>
          <dd>{{ search.client_id || '—' }}</dd>
          <dt class="text-muted-foreground">{{ t('authorize.account') }}</dt>
          <dd class="truncate">{{ me?.member?.email ?? '—' }}</dd>
        </dl>
        <Alert v-if="failure" variant="destructive">
          <AlertDescription>{{ failure }}</AlertDescription>
        </Alert>
        <p v-else class="flex items-center gap-2 text-muted-foreground">
          <LoaderCircle class="size-4 animate-spin" aria-hidden="true" />
          {{ t('authorize.binding') }}
        </p>
      </CardContent>
    </Card>
  </Page>
</template>
