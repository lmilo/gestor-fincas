<script setup lang="ts">
const modelo = defineModel<string | number | null>()
defineProps<{ id?: string; invalido?: boolean; disabled?: boolean }>()
</script>

<template>
  <select
    :id="id"
    v-model="modelo"
    :disabled="disabled"
    :aria-invalid="invalido || undefined"
    class="campo h-9 w-full rounded-[--radius-sm] border bg-surface px-2.5 text-sm text-ink focus:border-primary focus:outline-none focus:ring-3 focus:ring-primary/20 disabled:opacity-60"
    :class="invalido ? 'border-danger' : 'border-line'"
  >
    <slot />
  </select>
</template>
