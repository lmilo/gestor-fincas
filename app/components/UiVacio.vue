<script setup lang="ts">
/** Nunca una tabla con cero filas y nada mas: cada vacio dice que falta y
    ofrece la accion. Sin ilustraciones. Ver _branding/LAYOUT.md */
defineProps<{ titulo: string; descripcion?: string }>()
</script>

<template>
  <div class="flex flex-col items-center gap-3 px-6 py-12 text-center">
    <p class="font-display text-lg">{{ titulo }}</p>
    <p v-if="descripcion" class="max-w-sm text-sm text-ink-muted">{{ descripcion }}</p>
    <div v-if="$slots.default" class="mt-1">
      <slot />
    </div>
  </div>
</template>
