<script setup lang="ts">
definePageMeta({ layout: 'app', middleware: 'auth' })
useHead({ title: 'Papelera · Gestor de Fincas' })

const { data: lista, refresh } = await useFetch('/api/paseos/papelera')

async function restaurar(id: number) {
  await $fetch(`/api/paseos/${id}/restaurar`, { method: 'POST' })
  await refresh()
}

/** Los 30 días cuentan desde que se borró */
const diasQueQuedan = (eliminadoEn: string) =>
  Math.max(0, 30 - Math.floor((Date.now() - new Date(eliminadoEn).getTime()) / 86_400_000))
</script>

<template>
  <div class="flex flex-col gap-6">
    <div>
      <h1 class="font-display text-2xl">Papelera</h1>
      <p class="mt-1 text-sm text-ink-muted">
        Los paseos borrados se pueden restaurar durante 30 días. Después se van de verdad.
      </p>
    </div>

    <UiTarjeta sin-relleno>
      <UiVacio
        v-if="!lista?.length"
        titulo="La papelera está vacía"
        descripcion="Nada que restaurar. Cuando alguien borre un paseo, aparece aquí."
      >
        <UiBoton variante="secundario" @click="navigateTo('/paseos')">Ver mis paseos</UiBoton>
      </UiVacio>

      <ul v-else class="divide-y divide-[--line]">
        <li v-for="p in lista" :key="p.id" class="flex flex-wrap items-center gap-3 px-5 py-3">
          <div class="flex-1">
            <p class="font-medium">{{ p.nombre }}</p>
            <p class="text-xs text-ink-muted">
              {{ rangoFechas(p.fechaInicio, p.fechaFin) }}
              <span class="text-ink-subtle">
                · borrado {{ haceCuanto(p.eliminadoEn) }} ·
                {{ diasQueQuedan(String(p.eliminadoEn)) }} días para restaurarlo
              </span>
            </p>
          </div>
          <UiBoton @click="restaurar(p.id)">Restaurar</UiBoton>
        </li>
      </ul>
    </UiTarjeta>
  </div>
</template>
