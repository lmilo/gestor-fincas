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

/**
 * Solo las variantes con cuerpo llevan arcilla.
 *
 * `fantasma` es texto que responde, no un objeto: darle relieve pondria a
 * competir por atencion a los tres botones de cada fila de una tabla de
 * cincuenta y seis, que es exactamente lo que el sistema evita.
 */
const VARIANTES: Record<Variante, string> = {
  primario: 'clay clay-boton bg-primary text-primary-fg hover:bg-primary-hover border-transparent',
  secundario: 'clay clay-boton bg-surface text-ink border-line/60 hover:bg-sunken',
  fantasma: 'bg-transparent text-ink-muted border-transparent hover:bg-sunken hover:text-ink',
  peligro: 'clay clay-boton bg-surface text-danger border-line/60 hover:bg-danger-subtle hover:border-danger/50'
}

const TAMANOS: Record<Tamano, string> = {
  sm: 'h-8 px-3.5 text-xs gap-1.5 rounded-(--radius-sm)',
  md: 'h-10 px-5 text-sm gap-2'
}
</script>

<template>
  <button
    :type="type ?? 'button'"
    :disabled="disabled || cargando"
    :aria-busy="cargando"
    class="pressable inline-flex items-center justify-center rounded-(--radius) border font-medium disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
    :class="[VARIANTES[variante], TAMANOS[tamano]]"
  >
    <span
      v-if="cargando"
      class="size-3 shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent"
    />
    <slot />
  </button>
</template>
