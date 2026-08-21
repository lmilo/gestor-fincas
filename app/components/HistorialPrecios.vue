<script setup lang="ts">
/**
 * De dónde salió cada precio.
 *
 * Los precios son globales, así que cualquiera con cuenta puede meter uno malo y
 * afectar los cálculos de todos los grupos. Ver quién capturó cada uno y poder
 * ignorarlo es lo que hace que compartir precios sea sostenible: sin esto, un
 * dato falso no se distingue de uno bueno.
 */
const { productoId, nombre } = defineProps<{ productoId: number; nombre: string }>()
const emit = defineEmits<{ cerrar: []; cambio: [] }>()

const { data: historial, refresh } = await useFetch(() => `/api/productos/${productoId}/precios`)
const ocupado = ref(false)

async function alternarIgnorado(id: number, ignorado: boolean) {
  ocupado.value = true
  try {
    await $fetch(`/api/precios/${id}/ignorar`, { method: 'PATCH', body: { ignorado } })
    await refresh()
    emit('cambio')
  } finally {
    ocupado.value = false
  }
}
</script>

<template>
  <UiTarjeta :titulo="`Precios de ${nombre}`" sin-relleno>
    <template #acciones>
      <UiBoton variante="fantasma" tamano="sm" @click="emit('cerrar')">Cerrar</UiBoton>
    </template>

    <p class="px-5 pt-4 text-xs text-ink-muted">
      El precio que se usa es la captura más reciente que no esté ignorada. Ignorar una no la borra:
      queda el rastro de quién la puso.
    </p>

    <UiVacio
      v-if="!historial?.length"
      titulo="Todavía no hay precios"
      descripcion="Captura uno a mano o usa el botón de buscar."
    />

    <UiTabla v-else>
      <thead>
        <tr class="border-b border-line bg-sunken text-xs tracking-wide text-ink-muted uppercase">
          <th class="px-4 py-2.5 text-left font-medium">Tienda</th>
          <th class="px-4 py-2.5 text-center font-medium">Precio</th>
          <th class="px-4 py-2.5 text-left font-medium">Cuándo</th>
          <th class="px-4 py-2.5 text-left font-medium">Quién y de dónde</th>
          <th class="px-4 py-2.5"></th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="p in historial"
          :key="p.id"
          class="border-b border-line last:border-0"
          :class="p.ignorado ? 'opacity-50' : ''"
        >
          <td class="px-4 py-2">{{ p.tienda }}</td>
          <td class="cifra px-4 py-2 text-center">
            {{ pesos(p.valor) }}
            <span v-if="p.ignorado" class="ml-1 text-2xs font-normal text-ink-subtle">ignorado</span>
          </td>
          <td class="px-4 py-2 text-xs" :class="precioEstaViejo(p.capturadoEn) ? 'text-warning-subtle-fg' : 'text-ink-muted'">
            {{ haceCuanto(p.capturadoEn) }}
          </td>
          <td class="px-4 py-2 text-xs text-ink-muted">
            {{ p.capturadoPor ?? 'cuenta borrada' }}
            <UiInsignia v-if="p.origen === 'scraping'" class="ml-1">de Éxito</UiInsignia>
            <UiInsignia v-else class="ml-1">a mano</UiInsignia>
            <a
              v-if="p.urlOrigen"
              :href="p.urlOrigen"
              target="_blank"
              rel="noopener"
              class="ml-1 text-primary hover:underline"
            >
              ver ↗
            </a>
          </td>
          <td class="px-4 py-2 text-right">
            <UiBoton
              variante="fantasma"
              tamano="sm"
              :disabled="ocupado"
              @click="alternarIgnorado(p.id, !p.ignorado)"
            >
              {{ p.ignorado ? 'Volver a usar' : 'Ignorar' }}
            </UiBoton>
          </td>
        </tr>
      </tbody>
    </UiTabla>
  </UiTarjeta>
</template>
