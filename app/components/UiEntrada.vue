<script setup lang="ts">
const modelo = defineModel<string | number | null>()
defineProps<{ id?: string; invalido?: boolean; type?: string; placeholder?: string; disabled?: boolean; min?: number | string; max?: number | string; step?: number | string; lista?: string }>()
</script>

<template>
  <input
    :id="id"
    v-model="modelo"
    :type="type ?? 'text'"
    :placeholder="placeholder"
    :disabled="disabled"
    :min="min"
    :max="max"
    :step="step"
    :list="lista"
    :aria-invalid="invalido || undefined"
    class="campo clay-hundido h-10 w-full rounded-(--radius) border bg-sunken px-3 text-sm text-ink placeholder:text-ink-placeholder focus:border-primary focus:outline-none focus:ring-3 focus:ring-primary/20 disabled:opacity-60"
    :class="invalido ? 'border-danger' : 'border-line'"
  >
</template>
