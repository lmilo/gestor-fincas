<script setup lang="ts">
const ruta = useRoute()
const paseoId = computed(() => Number(ruta.params.id))

const { data: paseo } = usePaseoActual()
const { data: carros, refresh } = await useFetch(() => `/api/paseos/${paseoId.value}/vehiculos`)
const { data: gente } = await useFetch(() => `/api/paseos/${paseoId.value}/huespedes`)

// Misma clave que la pantalla de liquidación: el costo del transporte depende
// del modo de reparto y esa cuenta vive en el servidor, no aquí
const { data: liq, refresh: refrescarLiq } = await useFetch(
  () => `/api/paseos/${paseoId.value}/liquidacion`,
  { key: `liquidacion-${ruta.params.id}` }
)

async function guardarPresupuesto(monto: number) {
  await $fetch(`/api/paseos/${paseoId.value}`, {
    method: 'PATCH',
    body: { presupuestoTransporte: monto }
  })
  await Promise.all([refrescarLiq(), refrescarPaseo(paseoId.value)])
}

const confirmados = computed(() => gente.value?.filter((h) => h.estado === 'confirmado') ?? [])
const usanTransporte = computed(() => confirmados.value.filter((h) => !h.llegaPorSuCuenta))

const creando = ref(false)
const guardando = ref(false)
const nuevo = reactive({ descripcion: '', cupos: 4, gastoTotal: 0, conductorId: null as number | null })

/** En qué carro va cada quien: un huésped no puede estar en dos */
const carroDe = computed(() => {
  const m = new Map<number, number>()
  for (const c of carros.value ?? []) for (const id of c.pasajerosIds) m.set(id, c.id)
  return m
})

const sinCarro = computed(() =>
  usanTransporte.value.filter((h) => !carroDe.value.has(h.id))
)

async function cambiar(cambios: Record<string, unknown>) {
  await $fetch(`/api/paseos/${paseoId.value}`, { method: 'PATCH', body: cambios })
  await refrescarPaseo(paseoId.value)
}

async function crear() {
  guardando.value = true
  try {
    await $fetch(`/api/paseos/${paseoId.value}/vehiculos`, { method: 'POST', body: nuevo })
    Object.assign(nuevo, { descripcion: '', cupos: 4, gastoTotal: 0, conductorId: null })
    creando.value = false
    await refresh()
  } finally {
    guardando.value = false
  }
}

async function actualizarCarro(id: number, cambios: Record<string, unknown>) {
  await $fetch(`/api/paseos/${paseoId.value}/vehiculos/${id}`, { method: 'PATCH', body: cambios })
  await refresh()
}

async function borrarCarro(id: number) {
  await $fetch(`/api/paseos/${paseoId.value}/vehiculos/${id}`, { method: 'DELETE' })
  await refresh()
}

async function montar(vehiculoId: number, huespedId: number, subir: boolean) {
  const actual = carros.value?.find((c) => c.id === vehiculoId)?.pasajerosIds ?? []
  const huespedIds = subir ? [...actual, huespedId] : actual.filter((i) => i !== huespedId)
  try {
    await $fetch(`/api/paseos/${paseoId.value}/vehiculos/${vehiculoId}/pasajeros`, {
      method: 'PUT',
      body: { huespedIds }
    })
  } catch (e: any) {
    alert(mensajeError(e, 'No se pudo montar a esa persona'))
  }
  await refresh()
}
</script>

<template>
  <div v-if="paseo" class="flex flex-col gap-6">
    <PanelPresupuesto
      v-if="liq"
      :presupuesto="liq.presupuestos.transporte"
      nombre="transporte"
      etiqueta-gastado="Va costando"
      etiqueta-proyectado=""
      :nota="`${usanTransporte.length} ${usanTransporte.length === 1 ? 'persona lo usa' : 'personas lo usan'}`"
      aviso-excedido="Lo que ya está anotado se pasa de lo que pensaban poner."
      aviso-se-va-a-pasar="Con lo anotado te pasas por"
      ayuda-sin-presupuesto="Ponle un presupuesto y te avisamos si la gasolina o la buseta se pasan de lo que pensaban."
      @guardar="guardarPresupuesto"
    />

    <UiTarjeta titulo="Cómo se viaja">
      <div class="grid gap-4 sm:grid-cols-3">
        <UiCampo v-slot="{ id }" etiqueta="Modo">
          <UiSelect
            :id="id"
            :model-value="paseo.modoTransporte"
            @update:model-value="(v) => cambiar({ modoTransporte: v })"
          >
            <option v-for="(txt, val) in MODO_TRANSPORTE" :key="val" :value="val">{{ txt }}</option>
          </UiSelect>
        </UiCampo>

        <UiCampo
          v-if="paseo.modoTransporte === 'global'"
          v-slot="{ id }"
          etiqueta="Monto total"
          ayuda="Buseta, chiva o flota. Se divide entre quienes lo usan"
        >
          <UiEntrada
            :id="id"
            type="number"
            min="0"
            :model-value="paseo.transporteMontoGlobal"
            @update:model-value="(v) => cambiar({ transporteMontoGlobal: Number(v) })"
          />
        </UiCampo>

        <UiCampo
          v-if="paseo.modoTransporte === 'por_persona'"
          v-slot="{ id }"
          etiqueta="Valor por persona"
          ayuda="Tiquete individual de flota"
        >
          <UiEntrada
            :id="id"
            type="number"
            min="0"
            :model-value="paseo.transporteValorPersona"
            @update:model-value="(v) => cambiar({ transporteValorPersona: Number(v) })"
          />
        </UiCampo>

        <div class="flex items-end text-xs text-ink-muted">
          <p>
            {{ usanTransporte.length }} de {{ confirmados.length }} confirmados usan el transporte.
            <template v-if="confirmados.length - usanTransporte.length">
              {{ confirmados.length - usanTransporte.length }} llegan por su cuenta y no pagan.
            </template>
          </p>
        </div>
      </div>
    </UiTarjeta>

    <template v-if="paseo.modoTransporte === 'por_vehiculo'">
      <div class="flex items-center justify-between gap-3">
        <p class="text-sm text-ink-muted">
          El gasto de cada carro se divide entre quienes van en él.
        </p>
        <UiBoton @click="creando = !creando">{{ creando ? 'Cancelar' : 'Agregar vehículo' }}</UiBoton>
      </div>

      <UiTarjeta v-if="creando" titulo="Vehículo nuevo">
        <form class="grid gap-4 sm:grid-cols-4" @submit.prevent="crear">
          <UiCampo v-slot="{ id }" etiqueta="Descripción" requerido>
            <UiEntrada :id="id" v-model="nuevo.descripcion" placeholder="Carro de Juan" />
          </UiCampo>
          <UiCampo v-slot="{ id }" etiqueta="Cupos">
            <UiEntrada :id="id" v-model="nuevo.cupos" type="number" min="1" />
          </UiCampo>
          <UiCampo v-slot="{ id }" etiqueta="Gasto" ayuda="Gasolina + peajes">
            <UiEntrada :id="id" v-model="nuevo.gastoTotal" type="number" min="0" />
          </UiCampo>
          <div class="flex items-end">
            <UiBoton type="submit" :cargando="guardando">Agregar</UiBoton>
          </div>
        </form>
      </UiTarjeta>

      <UiVacio
        v-if="!carros?.length"
        titulo="Todavía no hay vehículos"
        descripcion="Registra los carros con su gasto y monta a la gente en cada uno."
      >
        <UiBoton @click="creando = true">Agregar vehículo</UiBoton>
      </UiVacio>

      <div v-else class="grid gap-4 lg:grid-cols-2">
        <UiTarjeta v-for="c in carros" :key="c.id" :titulo="c.descripcion">
          <template #acciones>
            <UiBoton variante="peligro" tamano="sm" @click="borrarCarro(c.id)">Borrar</UiBoton>
          </template>

          <div class="flex flex-wrap items-end gap-4">
            <UiCampo v-slot="{ id }" etiqueta="Gasto total" class="w-36">
              <UiEntrada
                :id="id"
                type="number"
                min="0"
                :model-value="c.gastoTotal"
                @update:model-value="(v) => actualizarCarro(c.id, { gastoTotal: Number(v) })"
              />
            </UiCampo>
            <p class="pb-2 text-xs text-ink-muted">
              {{ c.pasajerosIds.length }} a bordo ·
              <strong class="tabular text-ink">
                {{ pesos(c.pasajerosIds.length ? Math.floor(c.gastoTotal / c.pasajerosIds.length) : 0) }}
              </strong>
              c/u
            </p>
          </div>

          <ul class="mt-4 flex flex-col gap-1">
            <li v-for="h in usanTransporte" :key="h.id" class="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                class="size-4 accent-primary"
                :checked="c.pasajerosIds.includes(h.id)"
                :disabled="carroDe.get(h.id) !== undefined && carroDe.get(h.id) !== c.id"
                @change="montar(c.id, h.id, ($event.target as HTMLInputElement).checked)"
              >
              <span :class="carroDe.get(h.id) !== undefined && carroDe.get(h.id) !== c.id ? 'text-ink-subtle' : ''">
                {{ h.nombreCompleto }}
              </span>
              <span
                v-if="carroDe.get(h.id) !== undefined && carroDe.get(h.id) !== c.id"
                class="text-2xs text-ink-subtle"
              >
                va en otro carro
              </span>
            </li>
          </ul>
        </UiTarjeta>
      </div>

      <p v-if="sinCarro.length" class="aviso rounded-[--radius-sm] border px-3 py-2 text-xs">
        Sin carro asignado: {{ sinCarro.map((h) => h.nombreCompleto).join(', ') }}. No van a pagar transporte.
      </p>
    </template>
  </div>
</template>
