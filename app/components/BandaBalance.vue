<script setup lang="ts">
/**
 * El pie de un libro de contabilidad: los conceptos en fila, la doble regla,
 * y la cifra de cierre.
 *
 * Reemplaza la fila de tarjetas-métrica que había antes. Cuatro cajas iguales
 * con un número grande cada una es el patrón de dashboard por defecto, y además
 * miente sobre la jerarquía: hace ver «Recaudado» tan importante como el total.
 * Aquí los conceptos suman hacia un cierre, que es lo que de verdad pasa.
 */
interface Concepto {
  etiqueta: string
  valor: number
  nota?: string
  /** Tiñe la nota, no la cifra: el acento cálido solo conserva su fuerza
      mientras siga siendo escaso */
  incompleto?: boolean
}

defineProps<{
  conceptos: Concepto[]
  cierreEtiqueta: string
  cierreValor: number
  cierreNota?: string
}>()
</script>

<template>
  <section class="clay rounded-(--radius-clay) border border-line/60 bg-surface">
    <div class="flex flex-wrap items-stretch gap-y-4 px-5 py-4">
      <dl class="flex min-w-0 flex-1 flex-wrap gap-x-8 gap-y-4">
        <div v-for="c in conceptos" :key="c.etiqueta" class="min-w-24">
          <dt class="text-xs text-ink-muted">{{ c.etiqueta }}</dt>
          <dd class="cifra mt-0.5 text-base">{{ pesos(c.valor) }}</dd>
          <dd
            v-if="c.nota"
            class="mt-0.5 text-2xs"
            :class="c.incompleto ? 'text-warning-subtle-fg' : 'text-ink-subtle'"
          >
            {{ c.nota }}
          </dd>
        </div>
      </dl>

      <!-- Una sola regla vertical, la que separa los conceptos del cierre.
           No una por columna: eso convertiría el balance en una grilla. -->
      <div class="hidden self-stretch border-l border-line pl-8 sm:block" />

      <div class="min-w-40 sm:text-right">
        <dt class="text-xs font-medium text-ink-muted">{{ cierreEtiqueta }}</dt>
        <dd class="cifra mt-0.5 text-2xl">{{ pesos(cierreValor) }}</dd>
        <dd v-if="cierreNota" class="mt-0.5 text-2xs text-ink-subtle">{{ cierreNota }}</dd>
      </div>
    </div>

    <!-- La doble regla del libro: una fina, un pelo de aire, una gruesa.
         Dice "esto es definitivo, no sigue sumando". -->
    <div class="regla-total" />

    <div v-if="$slots.default" class="px-5 py-3 text-sm">
      <slot />
    </div>
  </section>
</template>
