<script setup lang="ts">
/**
 * Marca discreta de que la pantalla se está actualizando sola.
 *
 * Sin esto, un dato que cambia solo se lee como un error: uno mira la cifra, la
 * ve distinta y no sabe si se equivocó al leer. Decir "se actualiza sola" una
 * vez, en pequeño, quita esa duda para siempre.
 */
const { pausado = false } = defineProps<{ pausado?: boolean }>()
</script>

<template>
  <span class="inline-flex items-center gap-1.5 text-2xs text-ink-subtle">
    <span
      class="size-1.5 rounded-full"
      :class="pausado ? 'bg-ink-subtle' : 'bg-success'"
      aria-hidden="true"
    />
    {{ pausado ? 'pausado mientras escribes' : 'se actualiza sola' }}
  </span>
</template>
