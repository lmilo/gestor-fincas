<script setup lang="ts">
const ruta = useRoute()
const paseoId = computed(() => Number(ruta.params.id))

const { data: paseo } = usePaseoActual()
const { data: liq } = await useFetch(() => `/api/paseos/${paseoId.value}/liquidacion`, {
  key: `liquidacion-${ruta.params.id}`
})

const editando = ref(false)
const guardando = ref(false)
const borrando = ref(false)

const form = reactive({ nombre: '', estado: '', fechaInicio: '', fechaFin: '', diasConsumo: 2, notas: '' })

watchEffect(() => {
  if (!paseo.value) return
  Object.assign(form, {
    nombre: paseo.value.nombre,
    estado: paseo.value.estado,
    fechaInicio: paseo.value.fechaInicio,
    fechaFin: paseo.value.fechaFin,
    diasConsumo: paseo.value.diasConsumo,
    notas: paseo.value.notas ?? ''
  })
})

async function guardar() {
  guardando.value = true
  try {
    await $fetch(`/api/paseos/${paseoId.value}`, { method: 'PATCH', body: form })
    editando.value = false
    await refrescarPaseo(paseoId.value)
  } finally {
    guardando.value = false
  }
}

async function borrar() {
  if (!confirm(`¿Borro "${paseo.value?.nombre}" con todo lo que tiene dentro?`)) return
  borrando.value = true
  try {
    await $fetch(`/api/paseos/${paseoId.value}`, { method: 'DELETE' })
    await navigateTo('/paseos')
  } finally {
    borrando.value = false
  }
}

const cuota = computed(() =>
  liq.value?.confirmados ? Math.round(liq.value.costos.total / liq.value.confirmados) : 0
)
</script>

<template>
  <div v-if="paseo" class="flex flex-col gap-6">
    <BandaBalance
      v-if="liq"
      :conceptos="[
        { etiqueta: 'Finca', valor: liq.costos.finca, incompleto: liq.avisos.sinFinca },
        { etiqueta: 'Mercado', valor: liq.costos.mercado, incompleto: liq.avisos.mercadoSinPrecio > 0 },
        { etiqueta: 'Licor', valor: liq.costos.licor, incompleto: liq.avisos.licorSinPrecio > 0 },
        { etiqueta: 'Transporte', valor: liq.costos.transporte }
      ]"
      cierre-etiqueta="Le toca a cada uno"
      :cierre-valor="cuota"
      :cierre-nota="`entre ${paseo.conteo.confirmados} confirmados`"
    >
      <div class="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <p>
          <span class="text-ink-muted">Recaudado</span>
          <span class="cifra ml-2 text-success-subtle-fg">{{ pesos(liq.recaudado) }}</span>
          <span class="ml-1 text-xs text-ink-subtle">
            {{ paseo.conteo.pagados }} de {{ paseo.conteo.confirmados }} pagaron
          </span>
        </p>
        <NuxtLink
          :to="`/paseos/${paseoId}/liquidacion`"
          class="text-primary underline-offset-4 hover:underline"
        >
          Ver el desglose por persona
        </NuxtLink>
      </div>
    </BandaBalance>

    <UiTarjeta titulo="Datos del paseo">
      <template #acciones>
        <div class="flex gap-2">
          <UiBoton variante="secundario" tamano="sm" @click="editando = !editando">
            {{ editando ? 'Cancelar' : 'Editar' }}
          </UiBoton>
          <UiBoton variante="peligro" tamano="sm" :cargando="borrando" @click="borrar">Borrar</UiBoton>
        </div>
      </template>

      <form v-if="editando" class="grid gap-4 sm:grid-cols-3" @submit.prevent="guardar">
        <UiCampo v-slot="{ id }" etiqueta="Nombre" class="sm:col-span-2">
          <UiEntrada :id="id" v-model="form.nombre" />
        </UiCampo>
        <UiCampo v-slot="{ id }" etiqueta="Estado">
          <UiSelect :id="id" v-model="form.estado">
            <option v-for="(txt, val) in ESTADO_PASEO" :key="val" :value="val">{{ txt }}</option>
          </UiSelect>
        </UiCampo>
        <UiCampo v-slot="{ id }" etiqueta="Salida">
          <UiEntrada :id="id" v-model="form.fechaInicio" type="date" />
        </UiCampo>
        <UiCampo v-slot="{ id }" etiqueta="Regreso">
          <UiEntrada :id="id" v-model="form.fechaFin" type="date" />
        </UiCampo>
        <UiCampo
          v-slot="{ id }"
          etiqueta="Días de consumo"
          ayuda="Cuántos días se come allá. Por defecto noches + 1"
        >
          <UiEntrada :id="id" v-model="form.diasConsumo" type="number" min="1" />
        </UiCampo>
        <UiCampo v-slot="{ id }" etiqueta="Notas" class="sm:col-span-3">
          <UiEntrada :id="id" v-model="form.notas" />
        </UiCampo>
        <div><UiBoton type="submit" :cargando="guardando">Guardar</UiBoton></div>
      </form>

      <dl v-else class="grid gap-4 sm:grid-cols-3">
        <div>
          <dt class="text-xs text-ink-muted">Fechas</dt>
          <dd class="mt-0.5">{{ rangoFechas(paseo.fechaInicio, paseo.fechaFin) }}</dd>
        </div>
        <div>
          <dt class="text-xs text-ink-muted">Finca</dt>
          <dd class="mt-0.5">
            <template v-if="paseo.fincaElegida">
              {{ paseo.fincaElegida.nombre }} · {{ paseo.fincaElegida.capacidadPersonas }} cupos
            </template>
            <span v-else class="text-warning-subtle-fg">Sin elegir</span>
          </dd>
        </div>
        <div>
          <dt class="text-xs text-ink-muted">Transporte</dt>
          <dd class="mt-0.5">{{ MODO_TRANSPORTE[paseo.modoTransporte] }}</dd>
        </div>
        <div v-if="paseo.notas" class="sm:col-span-3">
          <dt class="text-xs text-ink-muted">Notas</dt>
          <dd class="mt-0.5 text-sm">{{ paseo.notas }}</dd>
        </div>
      </dl>
    </UiTarjeta>

    <UiTarjeta v-if="paseo.conteo.pendientes" titulo="Hay gente esperando">
      <p class="text-sm text-ink-muted">
        {{ paseo.conteo.pendientes }}
        {{ paseo.conteo.pendientes === 1 ? 'persona se anotó' : 'personas se anotaron' }}
        por el link y todavía no {{ paseo.conteo.pendientes === 1 ? 'está confirmada' : 'están confirmadas' }}.
        Hasta que lo estén no cuentan para el mercado ni para las cuentas.
      </p>
      <div class="mt-3">
        <UiBoton @click="navigateTo(`/paseos/${paseoId}/huespedes`)">Revisar</UiBoton>
      </div>
    </UiTarjeta>
  </div>
</template>
