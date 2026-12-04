<script setup lang="ts">
import { Copy, TriangleAlert } from '@lucide/vue'
import { scopes } from '~/common'
import { useCopy, useRegistry } from '~/composables'
import { OrganizationKeyInput, UserKeyInput } from '~/models/api'
import { useCreateIamKey, useCreateMyKey, useGetMe } from '~/queries/api'
import { Alert, AlertDescription } from '~/components/ui/alert'
import { Button } from '~/components/ui/button'
import { Checkbox } from '~/components/ui/checkbox'
import { Dialog, DialogClose, DialogDescription, DialogFooter, DialogHeader, DialogScrollContent, DialogTitle } from '~/components/ui/dialog'
import { Field, FieldContent, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet } from '~/components/ui/field'
import { Input } from '~/components/ui/input'
import { useForm } from '@tanstack/vue-form'
import { computed, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { z } from 'zod'

const props = defineProps<{ level: 'organization' | 'user'; roles?: string[] }>()

const open = defineModel<boolean>('open', { required: true })

const { t, te } = useI18n()
const copy = useCopy()
const { registry, permission } = useRegistry()
const { data: me } = useGetMe()

const organization = useCreateIamKey()
const user = useCreateMyKey()
const creation = computed(() => (props.level === 'organization' ? organization : user))
const issued = computed(() => creation.value.data.value)

const days = z.number().int().min(1).max(365)
const role = (slug: string) => (te(`role.${slug}`) ? t(`role.${slug}`) : slug)

const choices = computed(() =>
  props.level === 'organization'
    ? (registry.value?.roles ?? []).filter((item) => !item.implicit).map((item) => item.slug)
    : (registry.value?.permissions ?? []).filter((item) => item.principals.includes('key') && !item.scopes.includes('system') && scopes(me.value?.permissions ?? [], item.name).length > 0).map((item) => item.name),
)

const draft = () => ({ name: '', picked: props.roles ?? (props.level === 'user' && choices.value.includes('tandem.reports.read') ? ['tandem.reports.read'] : []), days: 90 })

const form = useForm({
  defaultValues: draft(),
  onSubmit: ({ value }) => {
    const expires_at = new Date(Date.now() + value.days * 86_400_000).toISOString()
    if (props.level === 'organization') organization.mutate({ data: { name: value.name, roles: value.picked, expires_at } })
    else user.mutate({ data: { name: value.name, permissions: value.picked, expires_at } })
  },
})

function toggle(list: string[], name: string, checked: boolean) {
  return checked ? [...list, name] : list.filter((item) => item !== name)
}

watch(open, (value) => {
  if (!value) return
  form.reset(draft())
  organization.reset()
  user.reset()
})
</script>

<template>
  <Dialog v-model:open="open">
    <DialogScrollContent class="sm:max-w-lg" @interact-outside="(event) => issued && event.preventDefault()">
      <template v-if="issued">
        <DialogHeader>
          <DialogTitle>{{ t('keys.issued') }}</DialogTitle>
          <DialogDescription>{{ t('keys.once') }}</DialogDescription>
        </DialogHeader>
        <div class="flex items-center gap-2 rounded-lg border bg-muted/60 py-1.5 pr-1.5 pl-3">
          <code class="min-w-0 flex-1 font-mono text-[13px] break-all">{{ issued.key }}</code>
          <Button variant="ghost" size="icon-sm" :aria-label="t('ui.copy')" @click="copy(issued.key)">
            <Copy />
          </Button>
        </div>
        <Alert variant="destructive">
          <TriangleAlert />
          <AlertDescription>{{ t('keys.warning') }}</AlertDescription>
        </Alert>
        <DialogFooter>
          <DialogClose as-child>
            <Button>{{ t('ui.done') }}</Button>
          </DialogClose>
        </DialogFooter>
      </template>
      <form v-else class="grid gap-6" @submit.prevent="form.handleSubmit">
        <DialogHeader>
          <DialogTitle>{{ t('keys.create') }}</DialogTitle>
          <DialogDescription>{{ t('keys.once') }}</DialogDescription>
        </DialogHeader>
        <FieldGroup class="gap-5">
          <form.Field v-slot="{ field }" name="name" :validators="{ onChange: OrganizationKeyInput.shape.name }">
            <Field :data-invalid="!field.state.meta.isValid">
              <FieldLabel :for="field.name">
                {{ t('term.name') }}
              </FieldLabel>
              <Input
                :id="field.name"
                :model-value="field.state.value"
                :placeholder="t('keys.placeholder')"
                :aria-invalid="!field.state.meta.isValid"
                @update:model-value="(value) => field.handleChange(String(value))"
                @blur="field.handleBlur"
              />
              <FieldError v-if="!field.state.meta.isValid">
                {{ t('keys.invalid.name') }}
              </FieldError>
            </Field>
          </form.Field>
          <form.Field v-slot="{ field }" name="days" :validators="{ onChange: days }">
            <Field :data-invalid="!field.state.meta.isValid">
              <FieldLabel :for="field.name">
                {{ t('keys.days') }}
              </FieldLabel>
              <Input
                :id="field.name"
                type="number"
                min="1"
                max="365"
                :model-value="field.state.value"
                :aria-invalid="!field.state.meta.isValid"
                @update:model-value="(value) => field.handleChange(Number(value))"
                @blur="field.handleBlur"
              />
              <FieldError v-if="!field.state.meta.isValid">
                {{ t('keys.invalid.days') }}
              </FieldError>
              <FieldDescription v-else>
                {{ t('keys.range') }}
              </FieldDescription>
            </Field>
          </form.Field>
          <form.Field v-if="!roles" v-slot="{ field }" name="picked" :validators="{ onChange: level === 'organization' ? OrganizationKeyInput.shape.roles : UserKeyInput.shape.permissions.unwrap() }">
            <FieldSet :data-invalid="!field.state.meta.isValid">
              <FieldLegend variant="label">
                {{ t(level === 'organization' ? 'keys.roles' : 'term.permissions') }}
              </FieldLegend>
              <FieldDescription>{{ t(`keys.narrow.${level}`) }}</FieldDescription>
              <FieldGroup class="gap-3">
                <Field v-for="name in choices" :key="name" orientation="horizontal">
                  <Checkbox :id="name" :model-value="field.state.value.includes(name)" @update:model-value="(checked) => field.handleChange(toggle(field.state.value, name, checked === true))" />
                  <FieldContent>
                    <FieldLabel :for="name">
                      {{ level === 'organization' ? role(name) : permission(name) }}
                    </FieldLabel>
                    <FieldDescription class="font-mono text-xs">
                      {{ name }}
                    </FieldDescription>
                  </FieldContent>
                </Field>
              </FieldGroup>
              <FieldError v-if="!field.state.meta.isValid">
                {{ t(level === 'organization' ? 'keys.invalid.roles' : 'keys.invalid.permissions') }}
              </FieldError>
            </FieldSet>
          </form.Field>
        </FieldGroup>
        <DialogFooter>
          <DialogClose as-child>
            <Button type="button" variant="outline">
              {{ t('ui.cancel') }}
            </Button>
          </DialogClose>
          <Button type="submit" :disabled="creation.isPending.value">
            {{ t('ui.create') }}
          </Button>
        </DialogFooter>
      </form>
    </DialogScrollContent>
  </Dialog>
</template>
