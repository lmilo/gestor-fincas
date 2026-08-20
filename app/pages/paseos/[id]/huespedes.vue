<script setup lang="ts">
const ruta = useRoute()
const paseoId = computed(() => Number(ruta.params.id))

const { data: gente, refresh } = await useFetch(() => `/api/paseos/${paseoId.value}/huespedes`)
const { data: paseo } = usePaseoActual()

const { destellar, clase: claseDestello } = useDestello()

// Quien está confirmando gente quiere ver los que se acaban de anotar por el
// link, sin recargar a mano.
useRefrescoVivo([refresh, () => refrescarPaseo(paseoId.value)], { segundos: 15 })

const agregando = ref(false)
const guardando = ref(false)
const errores = ref<Record<string, string>>({})
const detalle = ref<number | null>(null)

const nuevo = reactive({
  nombreCompleto: '',
  telefono: '',
  documento: '',
  contactoEmergenciaNombre: '',
  contactoEmergenciaTelefono: '',
  tomaLicor: true,
  restriccion: 'ninguna' as keyof typeof RESTRICCION,
  restriccionDetalle: '',
  llegaPorSuCuenta: false
})

const pendientes = computed(() => gente.value?.filter((h) => h.estado === 'pendiente') ?? [])
const confirmados = computed(() => gente.value?.filter((h) => h.estado === 'confirmado') ?? [])
const rechazados = computed(() => gente.value?.filter((h) => h.estado === 'rechazado') ?? [])

const enlacePublico = computed(() =>
  paseo.value ? `${window.location.origin}/p/${paseo.value.tokenPublico}` : ''
)
const copiado = ref(false)

async function copiarEnlace() {
  await navigator.clipboard.writeText(enlacePublico.value)
  copiado.value = true
  setTimeout(() => (copiado.value = false), 2000)
}

async function recargar() {
  await Promise.all([refresh(), refrescarPaseo(paseoId.value)])
}

async function agregar() {
  errores.value = {}
  guardando.value = true
  try {
    await $fetch(`/api/paseos/${paseoId.value}/huespedes`, { method: 'POST', body: nuevo })
    Object.assign(nuevo, {
      nombreCompleto: '', telefono: '', documento: '',
      contactoEmergenciaNombre: '', contactoEmergenciaTelefono: '',
      tomaLicor: true, restriccion: 'ninguna', restriccionDetalle: '', llegaPorSuCuenta: false
    })
    agregando.value = false
    await recargar()
  } catch (e: any) {
    const campos = camposConError(e)
    errores.value = campos
    if (!Object.keys(campos).length) errores.value.nombreCompleto = mensajeError(e, 'No se pudo agregar')
  } finally {
    guardando.value = false
  }
}

async function actualizar(id: number, cambios: Record<string, unknown>) {
  await $fetch(`/api/paseos/${paseoId.value}/huespedes/${id}`, { method: 'PATCH', body: cambios })
  await recargar()
  // Solo si sigue en la tabla: al confirmar, la fila salta de la cola de
  // pendientes a la de confirmados, y ahí el destello se lo lleva el cambio.
  if (cambios.pagoRealizado !== undefined) destellar(id)
}

async function quitar(id: number) {
  await $fetch(`/api/paseos/${paseoId.value}/huespedes/${id}`, { method: 'DELETE' })
  await recargar()
}
</script>

<template>
  <div class="flex flex-col gap-6">
    <UiTarjeta titulo="Link para compartir">
      <div class="flex flex-wrap items-center gap-3">
        <code class="flex-1 truncate rounded-[--radius-sm] bg-sunken px-3 py-2 font-mono text-xs">
          <ClientOnly>{{ enlacePublico }}<template #fallback>…</template></ClientOnly>
        </code>
        <UiBoton variante="secundario" @click="copiarEnlace">
          {{ copiado ? 'Copiado' : 'Copiar' }}
        </UiBoton>
        <UiBoton @click="agregando = !agregando">
          {{ agregando ? 'Cancelar' : 'Agregar a mano' }}
        </UiBoton>
      </div>
      <p class="mt-2 text-xs text-ink-subtle">
        Quien entre por este link queda pendiente hasta que alguien lo confirme aquí. Los
        pendientes no cuentan para el mercado, el licor ni las cuentas.
      </p>
    </UiTarjeta>

    <UiTarjeta v-if="agregando" titulo="Agregar huésped">
      <form class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" @submit.prevent="agregar">
        <UiCampo v-slot="{ id, invalido }" etiqueta="Nombre completo" :error="errores.nombreCompleto" requerido>
          <UiEntrada :id="id" v-model="nuevo.nombreCompleto" :invalido="invalido" />
        </UiCampo>
        <UiCampo v-slot="{ id, invalido }" etiqueta="Teléfono" :error="errores.telefono" requerido>
          <UiEntrada :id="id" v-model="nuevo.telefono" :invalido="invalido" type="tel" />
        </UiCampo>
        <UiCampo v-slot="{ id }" etiqueta="Documento">
          <UiEntrada :id="id" v-model="nuevo.documento" />
        </UiCampo>
        <UiCampo v-slot="{ id }" etiqueta="Contacto de emergencia">
          <UiEntrada :id="id" v-model="nuevo.contactoEmergenciaNombre" />
        </UiCampo>
        <UiCampo v-slot="{ id }" etiqueta="Teléfono de emergencia">
          <UiEntrada :id="id" v-model="nuevo.contactoEmergenciaTelefono" type="tel" />
        </UiCampo>
        <UiCampo v-slot="{ id }" etiqueta="Alimentación">
          <UiSelect :id="id" v-model="nuevo.restriccion">
            <option v-for="(txt, val) in RESTRICCION" :key="val" :value="val">{{ txt }}</option>
          </UiSelect>
        </UiCampo>
        <UiCampo
          v-if="nuevo.restriccion === 'alergia'"
          v-slot="{ id }"
          etiqueta="¿A qué?"
          class="sm:col-span-2"
        >
          <UiEntrada :id="id" v-model="nuevo.restriccionDetalle" />
        </UiCampo>
        <div class="flex flex-col justify-end gap-2 text-sm">
          <label class="flex items-center gap-2">
            <input v-model="nuevo.tomaLicor" type="checkbox" class="accent-primary">
            Toma licor
          </label>
          <label class="flex items-center gap-2">
            <input v-model="nuevo.llegaPorSuCuenta" type="checkbox" class="accent-primary">
            Llega por su cuenta
          </label>
        </div>
        <div class="flex items-end">
          <UiBoton type="submit" :cargando="guardando">Agregar</UiBoton>
        </div>
      </form>
    </UiTarjeta>

    <UiTarjeta v-if="pendientes.length" titulo="Por confirmar" sin-relleno>
      <template #acciones>
        <UiInsignia tono="atencion">{{ pendientes.length }}</UiInsignia>
      </template>
      <ul class="divide-y divide-[--line]">
        <li v-for="h in pendientes" :key="h.id" class="flex flex-wrap items-center gap-3 px-5 py-3">
          <div class="flex-1">
            <p class="font-medium">{{ h.nombreCompleto }}</p>
            <p class="text-xs text-ink-muted">
              {{ h.telefono }}
              <template v-if="h.restriccion !== 'ninguna'"> · {{ RESTRICCION[h.restriccion] }}</template>
              <template v-if="!h.tomaLicor"> · no toma</template>
              <span class="text-ink-subtle"> · se anotó {{ haceCuanto(h.createdAt) }}</span>
            </p>
          </div>
          <UiBoton tamano="sm" @click="actualizar(h.id, { estado: 'confirmado' })">Confirmar</UiBoton>
          <UiBoton variante="peligro" tamano="sm" @click="actualizar(h.id, { estado: 'rechazado' })">
            Rechazar
          </UiBoton>
        </li>
      </ul>
    </UiTarjeta>

    <UiTarjeta sin-relleno>
      <template #acciones>
        <span class="text-xs text-ink-muted">{{ confirmados.length }} confirmados</span>
      </template>

      <UiVacio
        v-if="!confirmados.length"
        titulo="Todavía no hay nadie confirmado"
        descripcion="Comparte el link o agrega gente a mano. Sin confirmados no hay cálculos que hacer."
      >
        <UiBoton @click="agregando = true">Agregar huésped</UiBoton>
      </UiVacio>

      <UiTabla v-else>
        <thead>
          <tr class="border-b border-line bg-sunken text-xs tracking-wide text-ink-muted uppercase">
            <th class="px-4 py-2.5 text-left font-medium">Huésped</th>
            <th class="px-4 py-2.5 text-left font-medium">Contacto</th>
            <th class="px-4 py-2.5 text-left font-medium">Consumo</th>
            <th class="px-4 py-2.5 text-center font-medium">Pagó</th>
            <th class="px-4 py-2.5 text-right font-medium"></th>
          </tr>
        </thead>
        <tbody>
          <template v-for="h in confirmados" :key="h.id">
            <tr
              class="border-b border-line transicion-suave hover:bg-sunken"
              :class="claseDestello(h.id)"
            >
              <td class="px-4 py-2.5">
                <button type="button" class="font-medium hover:underline" @click="detalle = detalle === h.id ? null : h.id">
                  {{ h.nombreCompleto }}
                </button>
                <span v-if="h.llegaPorSuCuenta" class="ml-2 text-2xs text-ink-subtle">llega por su cuenta</span>
              </td>
              <td class="px-4 py-2.5 text-ink-muted">{{ h.telefono }}</td>
              <td class="px-4 py-2.5">
                <div class="flex flex-wrap gap-1">
                  <UiInsignia v-if="h.restriccion !== 'ninguna'" tono="atencion">
                    {{ RESTRICCION[h.restriccion] }}
                  </UiInsignia>
                  <UiInsignia v-if="!h.tomaLicor">No toma</UiInsignia>
                </div>
              </td>
              <td class="px-4 py-2.5 text-center">
                <input
                  type="checkbox"
                  class="size-4 accent-primary"
                  :checked="h.pagoRealizado"
                  :aria-label="`Marcar pago de ${h.nombreCompleto}`"
                  @change="actualizar(h.id, { pagoRealizado: ($event.target as HTMLInputElement).checked })"
                >
              </td>
              <td class="px-4 py-2.5 text-right">
                <UiBoton variante="fantasma" tamano="sm" @click="quitar(h.id)">Quitar</UiBoton>
              </td>
            </tr>
            <tr v-if="detalle === h.id" class="border-b border-line bg-sunken">
              <td colspan="5" class="px-4 py-3">
                <dl class="grid gap-x-8 gap-y-2 text-xs sm:grid-cols-3">
                  <div><dt class="text-ink-subtle">Documento</dt><dd>{{ h.documento || '—' }}</dd></div>
                  <div>
                    <dt class="text-ink-subtle">Contacto de emergencia</dt>
                    <dd>{{ h.contactoEmergenciaNombre || '—' }} {{ h.contactoEmergenciaTelefono ? `· ${h.contactoEmergenciaTelefono}` : '' }}</dd>
                  </div>
                  <div>
                    <dt class="text-ink-subtle">Alimentación</dt>
                    <dd>{{ RESTRICCION[h.restriccion] }}{{ h.restriccionDetalle ? ` — ${h.restriccionDetalle}` : '' }}</dd>
                  </div>
                  <div v-if="h.pagoMarcadoEn">
                    <dt class="text-ink-subtle">Pagó</dt><dd>{{ fechaCorta(String(h.pagoMarcadoEn)) }}</dd>
                  </div>
                  <div>
                    <dt class="text-ink-subtle">Se anotó</dt>
                    <dd>{{ haceCuanto(h.createdAt) }} · {{ h.origenRegistro === 'publico' ? 'por el link' : 'a mano' }}</dd>
                  </div>
                </dl>
              </td>
            </tr>
          </template>
        </tbody>
      </UiTabla>
    </UiTarjeta>

    <details v-if="rechazados.length" class="text-sm">
      <summary class="cursor-pointer text-ink-muted">{{ rechazados.length }} rechazados</summary>
      <ul class="mt-2 flex flex-col gap-1">
        <li v-for="h in rechazados" :key="h.id" class="flex items-center gap-3 text-xs text-ink-subtle">
          <span class="flex-1">{{ h.nombreCompleto }} · {{ h.telefono }}</span>
          <UiBoton variante="fantasma" tamano="sm" @click="actualizar(h.id, { estado: 'pendiente' })">
            Devolver a pendientes
          </UiBoton>
        </li>
      </ul>
    </details>
  </div>
</template>
