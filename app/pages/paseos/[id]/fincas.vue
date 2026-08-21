<script setup lang="ts">
const ruta = useRoute()
const paseoId = computed(() => Number(ruta.params.id))

const { data: candidatas, refresh } = await useFetch(() => `/api/paseos/${paseoId.value}/fincas`)
const { data: catalogo, refresh: refrescarCatalogo } = await useFetch('/api/fincas')

// El costo de la finca elegida sale del servidor: normaliza las cotizadas por
// noche contra las noches del paseo, y esa cuenta no se duplica aquí
const { data: liq, refresh: refrescarLiq } = await useFetch(
  () => `/api/paseos/${paseoId.value}/liquidacion`,
  { key: `liquidacion-${ruta.params.id}` }
)

async function guardarPresupuesto(monto: number) {
  await $fetch(`/api/paseos/${paseoId.value}`, {
    method: 'PATCH',
    body: { presupuestoFinca: monto }
  })
  await Promise.all([refrescarLiq(), refrescarPaseo(paseoId.value)])
}

const agregando = ref(false)
const creandoNueva = ref(false)
const guardando = ref(false)
const errores = ref<Record<string, string>>({})
const seleccionada = ref<number | null>(null)

const nueva = reactive({
  nombre: '',
  ubicacion: '',
  capacidadPersonas: 10,
  valor: 0,
  modalidadValor: 'total' as 'total' | 'por_noche',
  url: '',
  telefonoContacto: ''
})

/** Las que ya están en el paseo no vuelven a ofrecerse */
const disponibles = computed(() => {
  const puestas = new Set(candidatas.value?.map((c) => c.fincaId))
  return (catalogo.value ?? []).filter((f) => !puestas.has(f.id))
})

async function recargar() {
  await Promise.all([refresh(), refrescarPaseo(paseoId.value)])
}

async function agregar() {
  if (!seleccionada.value) return
  guardando.value = true
  try {
    await $fetch(`/api/paseos/${paseoId.value}/fincas`, {
      method: 'POST',
      body: { fincaId: seleccionada.value }
    })
    seleccionada.value = null
    agregando.value = false
    await recargar()
  } finally {
    guardando.value = false
  }
}

async function crearYAgregar() {
  errores.value = {}
  guardando.value = true
  try {
    const finca = await $fetch('/api/fincas', { method: 'POST', body: nueva })
    await $fetch(`/api/paseos/${paseoId.value}/fincas`, {
      method: 'POST',
      body: { fincaId: finca.id }
    })
    Object.assign(nueva, { nombre: '', ubicacion: '', capacidadPersonas: 10, valor: 0, url: '', telefonoContacto: '' })
    creandoNueva.value = false
    await Promise.all([recargar(), refrescarCatalogo()])
  } catch (e: any) {
    const campos = camposConError(e)
    errores.value = campos
    if (!Object.keys(campos).length) errores.value.nombre = mensajeError(e, 'No se pudo crear')
  } finally {
    guardando.value = false
  }
}

async function cambiarEstado(candidataId: number, estado: string) {
  await $fetch(`/api/paseos/${paseoId.value}/fincas/${candidataId}`, {
    method: 'PATCH',
    body: { estado }
  })
  await recargar()
}

async function quitar(candidataId: number) {
  await $fetch(`/api/paseos/${paseoId.value}/fincas/${candidataId}`, { method: 'DELETE' })
  await recargar()
}

/** El techo puesto, si hay: cero significa «sin presupuesto» */
const techoFinca = computed(() => liq.value?.presupuestos.finca.presupuesto || null)

/** La más barata entre los confirmados, que es con la que se decide */
const mejorPorConfirmado = computed(() => {
  const vivas = (candidatas.value ?? []).filter(
    (c) => c.estado !== 'descartada' && c.valorPorConfirmado !== null
  )
  if (!vivas.length) return null
  return Math.min(...vivas.map((c) => c.valorPorConfirmado!))
})
</script>

<template>
  <div class="flex flex-col gap-6">
    <PanelPresupuesto
      v-if="liq"
      :presupuesto="liq.presupuestos.finca"
      nombre="la finca"
      etiqueta-gastado="La elegida cuesta"
      etiqueta-proyectado=""
      :nota="liq.finca ? liq.finca.nombre : 'todavía no hay elegida'"
      aviso-excedido="La finca que quedó elegida se pasa de lo que pensaban poner."
      aviso-se-va-a-pasar="La elegida se pasa por"
      ayuda-sin-presupuesto="Ponle un techo y te decimos qué candidatas caben en él."
      @guardar="guardarPresupuesto"
    />

    <div class="flex flex-wrap items-center justify-between gap-3">
      <p class="text-sm text-ink-muted">
        Anota las opciones que estén sonando y compará capacidad contra precio.
      </p>
      <div class="flex gap-2">
        <UiBoton variante="secundario" @click="agregando = !agregando; creandoNueva = false">
          Del catálogo
        </UiBoton>
        <UiBoton @click="creandoNueva = !creandoNueva; agregando = false">
          {{ creandoNueva ? 'Cancelar' : 'Finca nueva' }}
        </UiBoton>
      </div>
    </div>

    <UiTarjeta v-if="agregando" titulo="Agregar del catálogo">
      <div v-if="!disponibles.length" class="text-sm text-ink-muted">
        Ya agregaste todas las fincas del catálogo a este paseo.
      </div>
      <form v-else class="flex flex-wrap items-end gap-3" @submit.prevent="agregar">
        <UiCampo v-slot="{ id }" etiqueta="Finca" class="min-w-64 flex-1">
          <UiSelect :id="id" v-model="seleccionada">
            <option :value="null">Elegir…</option>
            <option v-for="f in disponibles" :key="f.id" :value="f.id">
              {{ f.nombre }} — {{ f.capacidadPersonas }} personas — {{ pesos(f.valor) }}
            </option>
          </UiSelect>
        </UiCampo>
        <UiBoton type="submit" :cargando="guardando" :disabled="!seleccionada">Agregar</UiBoton>
      </form>
    </UiTarjeta>

    <UiTarjeta v-if="creandoNueva" titulo="Finca nueva">
      <form class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" @submit.prevent="crearYAgregar">
        <UiCampo v-slot="{ id, invalido }" etiqueta="Nombre" :error="errores.nombre" requerido>
          <UiEntrada :id="id" v-model="nueva.nombre" :invalido="invalido" placeholder="Finca La Palma" />
        </UiCampo>
        <UiCampo v-slot="{ id }" etiqueta="Ubicación">
          <UiEntrada :id="id" v-model="nueva.ubicacion" placeholder="Santa Fe de Antioquia" />
        </UiCampo>
        <UiCampo v-slot="{ id, invalido }" etiqueta="Capacidad" :error="errores.capacidadPersonas" requerido>
          <UiEntrada :id="id" v-model="nueva.capacidadPersonas" :invalido="invalido" type="number" min="1" />
        </UiCampo>
        <UiCampo v-slot="{ id, invalido }" etiqueta="Valor" :error="errores.valor" requerido>
          <UiEntrada :id="id" v-model="nueva.valor" :invalido="invalido" type="number" min="0" />
        </UiCampo>
        <UiCampo v-slot="{ id }" etiqueta="Modalidad" ayuda="Se normaliza a total para comparar">
          <UiSelect :id="id" v-model="nueva.modalidadValor">
            <option value="total">Total del paseo</option>
            <option value="por_noche">Por noche</option>
          </UiSelect>
        </UiCampo>
        <UiCampo v-slot="{ id }" etiqueta="Teléfono">
          <UiEntrada :id="id" v-model="nueva.telefonoContacto" />
        </UiCampo>
        <UiCampo v-slot="{ id, invalido }" etiqueta="Enlace" :error="errores.url" class="sm:col-span-2">
          <UiEntrada :id="id" v-model="nueva.url" :invalido="invalido" placeholder="https://airbnb.com/..." />
        </UiCampo>
        <div class="flex items-end">
          <UiBoton type="submit" :cargando="guardando">Crear y agregar</UiBoton>
        </div>
      </form>
    </UiTarjeta>

    <UiTarjeta sin-relleno>
      <UiVacio
        v-if="!candidatas?.length"
        titulo="Todavía no hay fincas anotadas"
        descripcion="Agrega las opciones que estén sonando y compará capacidad y precio."
      >
        <UiBoton @click="creandoNueva = true">Agregar finca</UiBoton>
      </UiVacio>

      <UiTabla v-else>
        <thead>
          <tr class="border-b border-line bg-sunken text-xs tracking-wide text-ink-muted uppercase">
            <th class="px-4 py-2.5 text-left font-medium">Finca</th>
            <th class="px-4 py-2.5 text-center font-medium">Cupo</th>
            <th class="px-4 py-2.5 text-center font-medium">Valor total</th>
            <th class="px-4 py-2.5 text-center font-medium">Si se llena</th>
            <th class="px-4 py-2.5 text-center font-medium">Con los que van</th>
            <th class="px-4 py-2.5 text-left font-medium">Estado</th>
            <th class="px-4 py-2.5 text-right font-medium">Acciones</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="c in candidatas"
            :key="c.id"
            class="border-b border-line transition-colors last:border-0 hover:bg-sunken"
            :class="c.estado === 'descartada' ? 'opacity-55' : ''"
          >
            <td class="px-4 py-2.5">
              <div class="font-medium">
                <a v-if="c.url" :href="c.url" target="_blank" rel="noopener" class="hover:underline">
                  {{ c.nombre }} ↗
                </a>
                <span v-else>{{ c.nombre }}</span>
              </div>
              <div v-if="c.ubicacion" class="text-2xs text-ink-subtle">{{ c.ubicacion }}</div>
            </td>
            <td class="tabular px-4 py-2.5 text-center">{{ c.capacidadPersonas }}</td>
            <td class="tabular px-4 py-2.5 text-center">
              {{ pesos(c.valorTotal) }}
              <div v-if="c.modalidadValor === 'por_noche'" class="text-2xs text-ink-subtle">
                {{ pesos(c.valorNegociado ?? c.valor) }}/noche
              </div>
              <!-- Con un techo puesto, ver de una cuáles no caben ahorra el
                   trabajo de comparar a mano contra el presupuesto -->
              <div
                v-if="techoFinca && c.valorTotal > techoFinca"
                class="text-2xs text-warning-subtle-fg"
              >
                {{ pesos(c.valorTotal - techoFinca) }} sobre el presupuesto
              </div>
            </td>
            <!-- Dos divisiones distintas: entre el cupo dice si la finca es cara
                 o barata, entre los confirmados dice lo que pone cada uno hoy.
                 Se resalta la segunda porque es con la que se decide. -->
            <td class="tabular px-4 py-2.5 text-center text-ink-muted">
              {{ pesos(c.valorPorPersona) }}
            </td>
            <td
              class="tabular px-4 py-2.5 text-center"
              :class="
                c.valorPorConfirmado !== null && c.valorPorConfirmado === mejorPorConfirmado && c.estado !== 'descartada'
                  ? 'bg-primary-subtle font-semibold text-primary-subtle-fg'
                  : ''
              "
            >
              <template v-if="c.valorPorConfirmado !== null">
                {{ pesos(c.valorPorConfirmado) }}
                <div v-if="c.confirmados > c.capacidadPersonas" class="text-2xs text-warning-subtle-fg">
                  no caben: {{ c.confirmados }} en {{ c.capacidadPersonas }} cupos
                </div>
              </template>
              <span v-else class="text-2xs text-ink-subtle">nadie confirmado</span>
            </td>
            <td class="px-4 py-2.5">
              <UiInsignia :tono="TONO_CANDIDATA[c.estado]">{{ ESTADO_CANDIDATA[c.estado] }}</UiInsignia>
            </td>
            <td class="px-4 py-2.5">
              <div class="flex justify-end gap-1">
                <UiSelect
                  :model-value="c.estado"
                  class="!h-8 !w-auto !text-xs"
                  @update:model-value="(v) => cambiarEstado(c.id, String(v))"
                >
                  <option v-for="(txt, val) in ESTADO_CANDIDATA" :key="val" :value="val">{{ txt }}</option>
                </UiSelect>
                <UiBoton variante="peligro" tamano="sm" @click="quitar(c.id)">Quitar</UiBoton>
              </div>
            </td>
          </tr>
        </tbody>
      </UiTabla>
    </UiTarjeta>
  </div>
</template>
