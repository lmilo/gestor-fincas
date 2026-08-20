<script setup lang="ts">
/** Sin sombra en reposo: la sombra se reserva para lo que flota de verdad */
defineProps<{ titulo?: string; sinRelleno?: boolean }>()
</script>

<template>
  <section class="rounded-[--radius] border border-line bg-surface">
    <header
      v-if="titulo || $slots.acciones"
      class="flex items-center justify-between gap-3 border-b border-line px-5 py-3"
    >
      <h2 v-if="titulo" class="text-sm font-semibold">{{ titulo }}</h2>
      <slot name="acciones" />
    </header>
    <div :class="sinRelleno ? '' : 'p-5'">
      <slot />
    </div>
  </section>
</template>
