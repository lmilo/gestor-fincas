<script setup lang="ts">
import type { Tono } from '~~/shared/utils/etiquetas'

const { tono = 'neutro' } = defineProps<{ tono?: Tono }>()

const TONOS: Record<Tono, string> = {
  neutro: 'bg-sunken text-ink-muted border-line',
  primario: 'bg-primary-subtle text-primary-subtle-fg border-transparent',
  exito: 'bg-success-subtle text-success-subtle-fg border-transparent',
  atencion: 'bg-warning-subtle text-warning-subtle-fg border-transparent',
  peligro: 'bg-danger-subtle text-danger-subtle-fg border-transparent'
}
</script>

<template>
  <span
    class="inline-flex items-center rounded-[--radius-sm] border px-2 py-0.5 text-2xs font-medium whitespace-nowrap"
    :class="TONOS[tono]"
  >
    <slot />
  </span>
</template>
