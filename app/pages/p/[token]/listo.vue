<script setup lang="ts">
definePageMeta({ layout: false })
useHead({ title: 'Listo · Gestor de Fincas' })
</script>

<template>
  <div class="relative grid min-h-dvh place-items-center bg-paper px-5 text-ink">
    <div class="max-w-sm text-center">
      <h1 class="font-display text-3xl">Listo, quedaste anotado</h1>
      <p class="mt-3 text-sm text-ink-muted">
        Quien organiza tiene que confirmarte. Hasta entonces no cuentas para el cupo ni para
        las cuentas del paseo.
      </p>
      <p class="mt-6 text-xs text-ink-subtle">Ya puedes cerrar esta página.</p>
    </div>
  </div>
</template>
