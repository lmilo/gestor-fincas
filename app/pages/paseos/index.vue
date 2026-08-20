<script setup lang="ts">
definePageMeta({ layout: 'app', middleware: 'auth' })
useHead({ title: 'Paseos · Gestor de Fincas' })

const { data: lista, refresh } = await useFetch('/api/paseos')

const creando = ref(false)
const guardando = ref(false)
const errores = ref<Record<string, string>>({})

const nuevo = reactive({ nombre: '', fechaInicio: '', fechaFin: '' })

async function crear() {
  errores.value = {}
  guardando.value = true
  try {
    const paseo = await $fetch('/api/paseos', { method: 'POST', body: nuevo })
    await navigateTo(`/paseos/${paseo.id}`)
  } catch (e: any) {
    const campos = camposConError(e)
    errores.value = campos
    if (!Object.keys(campos).length) errores.value.nombre = mensajeError(e, 'No se pudo crear')
  } finally {
    guardando.value = false
  }
}
</script>

<template>
  <div class="flex flex-col gap-6">
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 class="font-display text-2xl">Paseos</h1>
        <p class="mt-1 text-sm text-ink-muted">
          Los que organizas tú y los que te compartieron. Cada uno lleva su finca, su gente y sus
          cuentas.
        </p>
      </div>
      <div class="flex gap-2">
        <UiBoton variante="fantasma" @click="navigateTo('/paseos/papelera')">Papelera</UiBoton>
        <UiBoton @click="creando = !creando">
          {{ creando ? 'Cancelar' : 'Nuevo paseo' }}
        </UiBoton>
      </div>
    </div>

    <UiTarjeta v-if="creando" titulo="Nuevo paseo">
      <form class="grid gap-4 sm:grid-cols-3" @submit.prevent="crear">
        <UiCampo v-slot="{ id, invalido }" etiqueta="Nombre" :error="errores.nombre" requerido class="sm:col-span-3">
          <UiEntrada :id="id" v-model="nuevo.nombre" :invalido="invalido" placeholder="Puente de diciembre" />
        </UiCampo>
        <UiCampo v-slot="{ id, invalido }" etiqueta="Salida" :error="errores.fechaInicio" requerido>
          <UiEntrada :id="id" v-model="nuevo.fechaInicio" :invalido="invalido" type="date" />
        </UiCampo>
        <UiCampo v-slot="{ id, invalido }" etiqueta="Regreso" :error="errores.fechaFin" requerido>
          <UiEntrada :id="id" v-model="nuevo.fechaFin" :invalido="invalido" type="date" />
        </UiCampo>
        <div class="flex items-end">
          <UiBoton type="submit" :cargando="guardando">Crear</UiBoton>
        </div>
      </form>
    </UiTarjeta>

    <UiTarjeta sin-relleno>
      <UiVacio
        v-if="!lista?.length"
        titulo="Todavía no hay paseos"
        descripcion="Crea el primero con sus fechas, o espera a que alguien te invite a colaborar en el suyo."
      >
        <UiBoton @click="creando = true">Nuevo paseo</UiBoton>
      </UiVacio>

      <UiTabla v-else>
        <thead>
          <tr class="border-b border-line bg-sunken text-xs tracking-wide text-ink-muted uppercase">
            <th class="px-4 py-2.5 text-left font-medium">Paseo</th>
            <th class="px-4 py-2.5 text-left font-medium">Fechas</th>
            <th class="px-4 py-2.5 text-left font-medium">Finca</th>
            <th class="px-4 py-2.5 text-right font-medium">Gente</th>
            <th class="px-4 py-2.5 text-left font-medium">Equipo</th>
            <th class="px-4 py-2.5 text-left font-medium">Estado</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="p in lista"
            :key="p.id"
            class="cursor-pointer border-b border-line transition-colors last:border-0 hover:bg-sunken"
            @click="navigateTo(`/paseos/${p.id}`)"
          >
            <td class="px-4 py-2.5">
              <span class="font-medium">{{ p.nombre }}</span>
              <!-- Saber de quien es cada paseo importa cuando la lista mezcla
                   los propios con los que a uno le compartieron -->
              <UiInsignia v-if="!p.esMio" class="ml-2">compartido</UiInsignia>
            </td>
            <td class="px-4 py-2.5 text-ink-muted">{{ rangoFechas(p.fechaInicio, p.fechaFin) }}</td>
            <td class="px-4 py-2.5">
              <span v-if="p.finca">{{ p.finca }}</span>
              <span v-else class="text-warning-subtle-fg">Sin finca elegida</span>
            </td>
            <td class="tabular px-4 py-2.5 text-right">
              {{ p.confirmados }}
              <span v-if="p.pendientes" class="text-warning-subtle-fg">+{{ p.pendientes }}</span>
            </td>
            <td class="px-4 py-2.5 text-ink-muted">
              {{ p.colaboradores + 1 }}
            </td>
            <td class="px-4 py-2.5">
              <UiInsignia :tono="TONO_PASEO[p.estado]">{{ ESTADO_PASEO[p.estado] }}</UiInsignia>
            </td>
          </tr>
        </tbody>
      </UiTabla>
    </UiTarjeta>
  </div>
</template>
