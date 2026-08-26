<script setup lang="ts">
const ruta = useRoute()
const paseoId = computed(() => Number(ruta.params.id))

const { data: gente, refresh } = await useFetch(() => `/api/paseos/${paseoId.value}/huespedes`)
const { data: paseo } = usePaseoActual()

const { destellar, clase: claseDestello } = useDestello()

// Quien está confirmando gente quiere ver los que se acaban de anotar por el
// link, sin recargar a mano.
useRefrescoVivo([refresh, () => refrescarPaseo(paseoId.value)], {
  segundos: 15,
  // Con una ficha abierta el refresco esperaría: recargar debajo de quien está
  // leyendo o corrigiendo datos es peor que mostrarlos con 15 segundos de atraso
  pausado: () => detalle.value !== null
})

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

/**
 * Lo que hay que tener presente al comprar, junto y de un golpe.
 *
 * Nadie va a abrir quince fichas para saber si alguien es alérgico a algo. Al
 * salir al mercado uno quiere leer una sola línea: "un vegano, una alérgica al
 * maní, dos que no toman".
 */
const aTenerEnCuenta = computed(() => {
  const vivos = confirmados.value
  const alergias = vivos
    .filter((h) => h.restriccion === 'alergia')
    .map((h) => ({ nombre: h.nombreCompleto, a: h.restriccionDetalle }))
  return {
    alergias,
    // Una alergia sin decir a qué es justo la que hay que ir a preguntar
    alergiasSinDetalle: alergias.filter((a) => !a.a).length,
    vegetarianos: vivos.filter((h) => h.restriccion === 'vegetariano').map((h) => h.nombreCompleto),
    veganos: vivos.filter((h) => h.restriccion === 'vegano').map((h) => h.nombreCompleto),
    noToman: vivos.filter((h) => !h.tomaLicor).map((h) => h.nombreCompleto),
    porSuCuenta: vivos.filter((h) => h.llegaPorSuCuenta).map((h) => h.nombreCompleto),
    sinEmergencia: vivos.filter((h) => !h.contactoEmergenciaTelefono).length
  }
})

const hayAlgoQueTenerEnCuenta = computed(() => {
  const c = aTenerEnCuenta.value
  return (
    c.alergias.length > 0 ||
    c.vegetarianos.length > 0 ||
    c.veganos.length > 0 ||
    c.noToman.length > 0 ||
    c.porSuCuenta.length > 0
  )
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
      <div class="flex flex-col gap-3 sm:flex-row sm:items-center">
        <code class="min-w-0 truncate rounded-(--radius-sm) bg-sunken px-3 py-2 font-mono text-xs sm:flex-1">
          <ClientOnly>{{ enlacePublico }}<template #fallback>…</template></ClientOnly>
        </code>
        <div class="flex gap-2">
          <UiBoton variante="secundario" class="flex-1 sm:flex-none" @click="copiarEnlace">
            {{ copiado ? 'Copiado' : 'Copiar' }}
          </UiBoton>
          <UiBoton class="flex-1 sm:flex-none" @click="agregando = !agregando">
            {{ agregando ? 'Cancelar' : 'Agregar a mano' }}
          </UiBoton>
        </div>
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
      <ul class="divide-y divide-(--line)">
        <li v-for="h in pendientes" :key="h.id" class="px-4 py-3 sm:flex sm:items-center sm:gap-3 sm:px-5">
          <div class="sm:flex-1">
            <p class="font-medium">{{ h.nombreCompleto }}</p>
            <p class="text-xs text-ink-muted">
              <a :href="`tel:${h.telefono}`" class="hover:underline">{{ h.telefono }}</a>
              <template v-if="h.restriccion !== 'ninguna'">
                · <span class="text-warning-subtle-fg">
                  {{ RESTRICCION[h.restriccion] }}<template v-if="h.restriccion === 'alergia' && h.restriccionDetalle">: {{ h.restriccionDetalle }}</template>
                </span>
              </template>
              <template v-if="!h.tomaLicor"> · no toma</template>
            </p>
            <p class="text-2xs text-ink-subtle">se anotó {{ haceCuanto(h.createdAt) }}</p>
          </div>
          <!-- En móvil los botones ocupan el ancho: son objetivos de pulgar,
               no de puntero -->
          <div class="mt-3 flex gap-2 sm:mt-0 sm:shrink-0">
            <UiBoton class="flex-1 sm:flex-none" @click="actualizar(h.id, { estado: 'confirmado' })">
              Confirmar
            </UiBoton>
            <UiBoton
              variante="peligro"
              class="flex-1 sm:flex-none"
              @click="actualizar(h.id, { estado: 'rechazado' })"
            >
              Rechazar
            </UiBoton>
          </div>
        </li>
      </ul>
    </UiTarjeta>

    <!-- Lo que hay que tener presente al comprar, junto y de un golpe. Nadie va
         a abrir quince fichas para saber si alguien es alérgico a algo. -->
    <UiTarjeta v-if="hayAlgoQueTenerEnCuenta" titulo="Para tener en cuenta">
      <ul class="flex flex-col gap-2 text-sm">
        <li v-for="(a, k) in aTenerEnCuenta.alergias" :key="`al-${k}`" class="flex flex-wrap gap-x-2">
          <span class="font-medium text-warning-subtle-fg">Alergia</span>
          <span>{{ a.nombre }}</span>
          <strong v-if="a.a" class="text-warning-subtle-fg">{{ a.a }}</strong>
          <span v-else class="text-warning-subtle-fg">— no dijo a qué, hay que preguntarle</span>
        </li>
        <li v-if="aTenerEnCuenta.veganos.length" class="flex flex-wrap gap-x-2">
          <span class="font-medium">Vegano</span>
          <span class="text-ink-muted">{{ aTenerEnCuenta.veganos.join(', ') }}</span>
        </li>
        <li v-if="aTenerEnCuenta.vegetarianos.length" class="flex flex-wrap gap-x-2">
          <span class="font-medium">Vegetariano</span>
          <span class="text-ink-muted">{{ aTenerEnCuenta.vegetarianos.join(', ') }}</span>
        </li>
        <li v-if="aTenerEnCuenta.noToman.length" class="flex flex-wrap gap-x-2">
          <span class="font-medium">No toman</span>
          <span class="text-ink-muted">{{ aTenerEnCuenta.noToman.join(', ') }}</span>
        </li>
        <li v-if="aTenerEnCuenta.porSuCuenta.length" class="flex flex-wrap gap-x-2">
          <span class="font-medium">Llegan por su cuenta</span>
          <span class="text-ink-muted">{{ aTenerEnCuenta.porSuCuenta.join(', ') }}</span>
        </li>
      </ul>
      <p v-if="aTenerEnCuenta.sinEmergencia" class="mt-3 text-xs text-ink-subtle">
        {{ aTenerEnCuenta.sinEmergencia }}
        {{ aTenerEnCuenta.sinEmergencia === 1 ? 'persona no dejó' : 'personas no dejaron' }}
        contacto de emergencia.
      </p>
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

      <template v-else>
        <!-- Lista y no <table>: en un celular cinco columnas no caben, y aquí
             no se está comparando nada (a diferencia de los precios, donde la
             tabla sí gana). Cada fila se apila en móvil y se alinea en columnas
             desde sm. -->
        <div class="hidden border-b border-line bg-sunken px-4 py-2.5 text-xs tracking-wide text-ink-muted uppercase sm:grid sm:grid-cols-[1fr_10rem_1fr_4rem_5rem] sm:gap-3">
          <span>Huésped</span>
          <span>Contacto</span>
          <span>Consumo</span>
          <span class="text-center">Pagó</span>
          <span></span>
        </div>

        <ul class="divide-y divide-(--line)">
          <li v-for="h in confirmados" :key="h.id" :class="claseDestello(h.id)">
            <div class="px-4 py-3 sm:grid sm:grid-cols-[1fr_10rem_1fr_4rem_5rem] sm:items-center sm:gap-3">
              <button
                type="button"
                class="group flex w-full items-center gap-1.5 text-left font-medium"
                :aria-expanded="detalle === h.id"
                @click="detalle = detalle === h.id ? null : h.id"
              >
                <svg
                  viewBox="0 0 24 24"
                  class="size-3 shrink-0 text-ink-subtle transition-transform group-hover:text-ink"
                  :class="detalle === h.id ? 'rotate-90' : ''"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2.5"
                  aria-hidden="true"
                >
                  <path d="M9 6l6 6-6 6" stroke-linecap="round" stroke-linejoin="round" />
                </svg>
                <span class="group-hover:underline">{{ h.nombreCompleto }}</span>
              </button>

              <a
                :href="`tel:${h.telefono}`"
                class="mt-1 block pl-[1.125rem] text-sm text-ink-muted hover:underline sm:mt-0 sm:pl-0"
              >
                {{ h.telefono }}
              </a>

              <div class="mt-1.5 flex flex-wrap gap-1 pl-[1.125rem] sm:mt-0 sm:pl-0">
                <UiInsignia v-if="h.restriccion !== 'ninguna'" tono="atencion">
                  {{ RESTRICCION[h.restriccion] }}<template v-if="h.restriccion === 'alergia'">{{ h.restriccionDetalle ? `: ${h.restriccionDetalle}` : ': ¿a qué?' }}</template>
                </UiInsignia>
                <UiInsignia v-if="!h.tomaLicor">No toma</UiInsignia>
                <UiInsignia v-if="h.llegaPorSuCuenta">Por su cuenta</UiInsignia>
              </div>

              <label class="mt-2.5 flex items-center gap-2 pl-[1.125rem] text-sm sm:mt-0 sm:justify-center sm:pl-0">
                <input
                  type="checkbox"
                  class="size-4 accent-primary"
                  :checked="h.pagoRealizado"
                  :aria-label="`Marcar pago de ${h.nombreCompleto}`"
                  @change="actualizar(h.id, { pagoRealizado: ($event.target as HTMLInputElement).checked })"
                >
                <span class="sm:hidden">Pagó</span>
              </label>

              <div class="mt-2 pl-[1.125rem] sm:mt-0 sm:pl-0 sm:text-right">
                <UiBoton variante="fantasma" tamano="sm" @click="quitar(h.id)">Quitar</UiBoton>
              </div>
            </div>

            <div v-if="detalle === h.id" class="border-t border-line bg-sunken px-4 py-4">
              <FichaHuesped :huesped="h" @guardado="recargar()" @cerrar="detalle = null" />
            </div>
          </li>
        </ul>
      </template>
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
