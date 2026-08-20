<script setup lang="ts">
/** Etiqueta encima del campo, nunca placeholder como etiqueta: desaparece
    justo cuando hace falta. Ver _branding/LAYOUT.md */
defineProps<{
  etiqueta: string
  error?: string | null
  ayuda?: string
  requerido?: boolean
}>()

const id = useId()
</script>

<template>
  <div class="flex flex-col gap-1.5">
    <label :for="id" class="text-xs font-medium text-ink-muted">
      {{ etiqueta }}
      <span v-if="requerido" class="text-danger" aria-hidden="true">*</span>
    </label>
    <slot :id="id" :invalido="Boolean(error)" />
    <p v-if="error" class="text-xs text-danger">{{ error }}</p>
    <p v-else-if="ayuda" class="text-xs text-ink-subtle">{{ ayuda }}</p>
  </div>
</template>
