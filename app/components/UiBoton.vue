<script setup lang="ts">
type Variante = 'primario' | 'secundario' | 'fantasma' | 'peligro'
type Tamano = 'sm' | 'md'

const {
  variante = 'primario',
  tamano = 'md',
  cargando = false,
  disabled = false
} = defineProps<{
  variante?: Variante
  tamano?: Tamano
  cargando?: boolean
  disabled?: boolean
  type?: 'button' | 'submit'
}>()

const VARIANTES: Record<Variante, string> = {
  primario: 'bg-primary text-primary-fg hover:bg-primary-hover border-transparent',
  secundario: 'bg-surface text-ink border-line hover:bg-sunken hover:border-line-strong',
  fantasma: 'bg-transparent text-ink-muted border-transparent hover:bg-sunken hover:text-ink',
  peligro: 'bg-transparent text-danger border-line hover:bg-danger-subtle hover:border-danger'
}

const TAMANOS: Record<Tamano, string> = {
  sm: 'h-8 px-3 text-xs gap-1.5',
  md: 'h-9 px-4 text-sm gap-2'
}
</script>

<template>
  <button
    :type="type ?? 'button'"
    :disabled="disabled || cargando"
    :aria-busy="cargando"
    class="pressable inline-flex items-center justify-center rounded-[--radius] border font-medium disabled:cursor-not-allowed disabled:opacity-50"
    :class="[VARIANTES[variante], TAMANOS[tamano]]"
  >
    <span
      v-if="cargando"
      class="size-3 shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent"
    />
    <slot />
  </button>
</template>
