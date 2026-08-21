<script setup lang="ts">
/**
 * Mercado y licor son la misma pantalla: una lista calculada contra los
 * huéspedes confirmados, comparada entre tiendas. Lo único que cambia es a
 * quién se le cuenta el consumo, y eso lo decide el motor, no esta vista.
 */
const { tipo } = defineProps<{ tipo: 'mercado' | 'licor' }>()

const ruta = useRoute()
const paseoId = computed(() => Number(ruta.params.id))

const { data: lista, refresh } = await useFetch(
  () => `/api/paseos/${paseoId.value}/items?tipo=${tipo}`,
  { key: `items-${ruta.params.id}-${tipo}` }
)
const { data: catalogo } = await useFetch(() => `/api/productos?tipo=${tipo}`, {
  key: `catalogo-${tipo}`
})
const { data: paseo } = usePaseoActual()
const { data: catalogos } = await useFetch('/api/catalogos', { key: 'catalogos' })

/** Qué catálogo traer. Vacío = todo el catálogo activo de este tipo */
const catalogoElegido = ref<number | null>(null)

async function guardarPresupuesto(monto: number) {
  await $fetch(`/api/paseos/${paseoId.value}`, {
    method: 'PATCH',
    body: tipo === 'licor' ? { presupuestoLicor: monto } : { presupuestoMercado: monto }
  })
  await Promise.all([refresh(), refrescarPaseo(paseoId.value)])
}

/**
 * Cuánta gente cuenta para esta lista. Sale del paseo y no del primer item,
 * porque con la lista vacía no hay item de donde sacarlo y la pantalla decía
 * "para 0 personas" habiendo tres confirmados.
 */
const personas = computed(() => {
  if (!paseo.value) return 0
  return tipo === 'licor' ? paseo.value.conteo.bebedores : paseo.value.conteo.confirmados
})

const { destellar, clase: claseDestello } = useDestello()
const agregando = ref(false)
const seleccionado = ref<number | null>(null)
const ocupado = ref(false)
const capturando = ref<{ itemId: number; productoId: number; tiendaId: number } | null>(null)
const precioNuevo = ref<number | null>(null)
const buscandoPrecios = ref<number | null>(null)
const candidatos = ref<any[] | null>(null)
const estadoTiendas = ref<any[] | null>(null)
const verHistorial = ref<{ id: number; nombre: string } | null>(null)

/**
 * Lo que la persona está escribiendo ahora mismo, por item.
 *
 * Se guarda aparte de `lista` porque cada cambio dispara un refresco del
 * servidor: sin este buffer, el número saltaría de vuelta al valor viejo
 * mientras se escribe.
 */
const editando = ref<Record<number, string>>({})

function alEscribir(itemId: number, valor: string) {
  editando.value = { ...editando.value, [itemId]: valor }
}

/** Guarda la cantidad como presentaciones enteras: seis bolsas, no 2 800 g */
async function guardarUnidades(item: any) {
  const crudo = editando.value[item.itemId]
  if (crudo === undefined) return

  const unidades = Number(crudo)
  const { [item.itemId]: _, ...resto } = editando.value
  editando.value = resto

  // Un campo vacío o un número imposible vuelve al cálculo por raciones
  if (crudo.trim() === '' || !Number.isFinite(unidades) || unidades < 0) {
    if (item.esOverride) await actualizar(item.itemId, { cantidadOverride: null })
    return
  }
  if (unidades === item.unidades) return

  await actualizar(item.itemId, {
    cantidadOverride: unidades * (item.producto.presentacionCantidad || 1)
  })
}

/**
 * Se mantiene al día con lo que marcan los demás.
 *
 * Es la pantalla donde más importa: dos personas en el supermercado marcando
 * lo comprado necesitan ver lo del otro para no llevar doble.
 *
 * Se pausa mientras hay un campo a medio escribir. Sin eso, escribir "12"
 * despacio y que un refresco lo devuelva a "0" a mitad de camino es la clase de
 * cosa que hace desconfiar de toda la pantalla.
 */
useRefrescoVivo([refresh, () => refrescarPaseo(paseoId.value)], {
  segundos: 10,
  pausado: () => Object.keys(editando.value).length > 0
})

async function volverASugerido(itemId: number) {
  const { [itemId]: _, ...resto } = editando.value
  editando.value = resto
  await actualizar(itemId, { cantidadOverride: null })
}

const enLista = computed(() => new Set(lista.value?.items.map((i) => i.producto.id)))
const disponibles = computed(() => (catalogo.value ?? []).filter((p) => !enLista.value.has(p.id)))

const porCategoria = computed(() => {
  const grupos = new Map<string, NonNullable<typeof lista.value>['items']>()
  for (const i of lista.value?.items ?? []) {
    const g = grupos.get(i.producto.categoria) ?? []
    g.push(i)
    grupos.set(i.producto.categoria, g)
  }
  return [...grupos.entries()]
})

const tiendaNombre = (id: number) => lista.value?.tiendas.find((t) => t.id === id)?.nombre ?? ''
const CLASE_TIENDA: Record<string, string> = {
  d1: 'text-tienda-d1',
  ara: 'text-tienda-ara',
  exito: 'text-tienda-exito'
}

async function sembrar() {
  ocupado.value = true
  try {
    await $fetch(`/api/paseos/${paseoId.value}/items/sembrar`, {
      method: 'POST',
      body: { tipo, catalogoId: catalogoElegido.value ?? undefined }
    })
    await refresh()
  } finally {
    ocupado.value = false
  }
}

async function agregar() {
  if (!seleccionado.value) return
  ocupado.value = true
  try {
    await $fetch(`/api/paseos/${paseoId.value}/items`, {
      method: 'POST',
      body: { productoId: seleccionado.value }
    })
    seleccionado.value = null
    agregando.value = false
    await refresh()
  } finally {
    ocupado.value = false
  }
}

async function actualizar(itemId: number, cambios: Record<string, unknown>) {
  await $fetch(`/api/paseos/${paseoId.value}/items/${itemId}`, { method: 'PATCH', body: cambios })
  await refresh()
  if (cambios.comprado !== undefined) destellar(itemId)
}

async function quitar(itemId: number) {
  await $fetch(`/api/paseos/${paseoId.value}/items/${itemId}`, { method: 'DELETE' })
  await refresh()
}

async function guardarPrecio() {
  if (!capturando.value || !precioNuevo.value) return
  await $fetch(`/api/productos/${capturando.value.productoId}/precios`, {
    method: 'POST',
    body: { tiendaId: capturando.value.tiendaId, valor: precioNuevo.value, origen: 'manual' }
  })
  capturando.value = null
  precioNuevo.value = null
  await refresh()
}

async function buscarPrecios(productoId: number) {
  buscandoPrecios.value = productoId
  candidatos.value = null
  try {
    const r = await $fetch<any>(`/api/productos/${productoId}/buscar-precios`, { method: 'POST' })
    candidatos.value = r.resultados
    estadoTiendas.value = r.tiendas
  } finally {
    buscandoPrecios.value = null
  }
}

async function confirmarCandidato(productoId: number, c: any) {
  await $fetch(`/api/productos/${productoId}/precios`, {
    method: 'POST',
    body: { tiendaId: c.tiendaId, valor: c.valor, urlOrigen: c.url, origen: 'scraping' }
  })
  candidatos.value = null
  estadoTiendas.value = null
  await refresh()
}

const titulo = computed(() => (tipo === 'licor' ? 'Licor' : 'Mercado'))
</script>

<template>
  <div v-if="lista" class="flex flex-col gap-6">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <p class="text-sm text-ink-muted">
        La cuenta sale de
        <strong class="text-ink">{{ personas }}</strong>
        {{ tipo === 'licor' ? (personas === 1 ? 'persona que toma' : 'personas que toman') : (personas === 1 ? 'persona' : 'personas') }} ·
        <strong class="text-ink">{{ lista.diasConsumo }}</strong>
        {{ lista.diasConsumo === 1 ? 'día' : 'días' }}, y es solo una referencia:
        escribe la cantidad que vayan a comprar de verdad.
        <UiEnVivo class="ml-1" :pausado="Object.keys(editando).length > 0" />
      </p>
      <div class="flex flex-wrap items-center gap-2">
        <!-- Traer un catálogo temático en vez de los sesenta y seis productos:
             un asado no necesita lenteja, y una finca con todo puesto no
             necesita papel higiénico. -->
        <UiSelect v-model="catalogoElegido" class="!h-9 !w-auto !text-xs">
          <option :value="null">Todo el catálogo</option>
          <option v-for="c in catalogos ?? []" :key="c.id" :value="c.id">
            {{ c.nombre }} ({{ c.productos }})
          </option>
        </UiSelect>
        <UiBoton variante="secundario" :cargando="ocupado" @click="sembrar">Traer</UiBoton>
        <UiBoton @click="agregando = !agregando">{{ agregando ? 'Cancelar' : 'Agregar producto' }}</UiBoton>
      </div>
    </div>

    <PanelPresupuesto
      :presupuesto="lista.presupuesto"
      :tipo="tipo"
      :items-comprados="lista.itemsComprados"
      :items-total="lista.items.length"
      @guardar="guardarPresupuesto"
    />

    <UiTarjeta v-if="agregando" :titulo="`Agregar a ${titulo.toLowerCase()}`">
      <div v-if="!disponibles.length" class="text-sm text-ink-muted">
        Ya está todo el catálogo en la lista.
      </div>
      <form v-else class="flex flex-wrap items-end gap-3" @submit.prevent="agregar">
        <UiCampo v-slot="{ id }" etiqueta="Producto" class="min-w-64 flex-1">
          <UiSelect :id="id" v-model="seleccionado">
            <option :value="null">Elegir…</option>
            <option v-for="p in disponibles" :key="p.id" :value="p.id">
              {{ p.nombre }} — {{ p.racionPorPersonaDia }} {{ p.unidadMedida }}/persona/día
            </option>
          </UiSelect>
        </UiCampo>
        <UiBoton type="submit" :disabled="!seleccionado" :cargando="ocupado">Agregar</UiBoton>
      </form>
    </UiTarjeta>

    <UiTarjeta v-if="candidatos" titulo="Resultados de la búsqueda">
      <p class="mb-3 text-xs text-ink-muted">
        Elige el que corresponda de verdad a tu producto. No se guarda nada hasta que confirmes.
      </p>

      <!-- Qué pasó con cada tienda. Sin esto, que D1 y Ara no aparezcan se lee
           como una búsqueda fallida en vez de lo que es: no publican precios. -->
      <ul v-if="estadoTiendas" class="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-2xs">
        <li v-for="t in estadoTiendas" :key="t.tiendaId" class="flex items-center gap-1.5">
          <span class="font-medium">{{ t.tienda }}</span>
          <span v-if="t.estado === 'ok'" class="text-ink-muted">
            {{ t.encontrados }} {{ t.encontrados === 1 ? 'resultado' : 'resultados' }}
          </span>
          <span v-else class="text-warning-subtle-fg">{{ t.motivo ?? 'sin proveedor' }}</span>
        </li>
      </ul>

      <div v-if="!candidatos.length" class="text-sm text-ink-muted">
        Ninguna tienda devolvió resultados. Captura los precios a mano.
      </div>
      <ul v-else class="flex flex-col gap-2">
        <li
          v-for="(c, k) in candidatos"
          :key="k"
          class="flex flex-wrap items-center gap-3 rounded-[--radius-sm] border border-line px-3 py-2"
        >
          <UiInsignia>{{ tiendaNombre(c.tiendaId) }}</UiInsignia>
          <span class="flex-1 text-sm">{{ c.nombre }}</span>
          <span class="tabular text-sm font-medium">{{ pesos(c.valor) }}</span>
          <UiBoton tamano="sm" @click="confirmarCandidato(c.productoId, c)">Es este</UiBoton>
        </li>
      </ul>
      <div class="mt-3">
        <UiBoton variante="fantasma" tamano="sm" @click="candidatos = null; estadoTiendas = null">
          Cerrar
        </UiBoton>
      </div>
    </UiTarjeta>

    <UiTarjeta sin-relleno>
      <UiVacio
        v-if="!lista.items.length"
        :titulo="`Todavía no hay nada en ${titulo.toLowerCase()}`"
        descripcion="Elige un catálogo arriba y dale Traer, o agrega producto por producto. Los catálogos temáticos evitan meter sesenta productos y quitar cuarenta."
      >
        <UiBoton :cargando="ocupado" @click="sembrar">Traer lo elegido</UiBoton>
      </UiVacio>

      <UiTabla v-else>
        <thead>
          <tr class="border-b border-line bg-sunken text-xs tracking-wide text-ink-muted uppercase">
            <th class="px-4 py-2.5 text-left font-medium">Producto</th>
            <th class="px-4 py-2.5 text-right font-medium">La cuenta da</th>
            <th class="px-4 py-2.5 text-right font-medium">Comprar</th>
            <th
              v-for="t in lista.tiendas"
              :key="t.id"
              class="px-4 py-2.5 text-right font-medium"
              :class="CLASE_TIENDA[t.slug]"
            >
              {{ t.nombre }}
            </th>
            <th class="px-4 py-2.5 text-center font-medium">
              <span aria-hidden="true">✓</span>
              <span class="sr-only">Comprado</span>
            </th>
            <th class="px-4 py-2.5"></th>
          </tr>
        </thead>

        <tbody v-for="[categoria, items] in porCategoria" :key="categoria">
          <tr>
            <td :colspan="5 + lista.tiendas.length" class="bg-sunken/60 px-4 py-1.5 text-2xs tracking-wide text-ink-subtle uppercase">
              {{ categoria }}
            </td>
          </tr>
          <tr
            v-for="i in items"
            :key="i.itemId"
            class="border-b border-line transicion-suave hover:bg-sunken"
            :class="[i.comprado ? 'opacity-55' : '', claseDestello(i.itemId)]"
          >
            <td class="px-4 py-2">
              <div class="font-medium">{{ i.producto.nombre }}</div>
              <div class="text-2xs text-ink-subtle">
                {{ i.producto.racionPorPersonaDia }} {{ i.producto.unidadMedida }}/persona/día
                <template v-if="i.producto.excluyeVegetarianos"> · sin vegetarianos</template>
              </div>
            </td>

            <!-- La cuenta por raciones es una referencia, no una orden: informa
                 cuánto daría el cálculo para que decidir sea fácil. -->
            <td class="tabular px-4 py-2 text-right whitespace-nowrap text-ink-muted">
              {{ i.unidadesSugeridas }}
              <span class="text-2xs text-ink-subtle">{{ i.producto.presentacionNombre }}</span>
              <div class="text-2xs text-ink-subtle">
                {{ cantidad(i.cantidadSugerida, i.producto.unidadMedida) }}
              </div>
            </td>

            <!-- Lo que de verdad se compra, y se escribe a mano. En
                 presentaciones enteras porque es lo que uno decide en el
                 supermercado: seis bolsas, no 2 800 gramos. -->
            <td class="px-4 py-2">
              <div class="flex items-center justify-end gap-1.5">
                <input
                  type="number"
                  min="0"
                  step="1"
                  inputmode="numeric"
                  class="campo tabular h-8 w-16 rounded-[--radius-sm] border bg-surface px-2 text-right text-sm font-semibold text-ink focus:border-primary focus:outline-none focus:ring-3 focus:ring-primary/20"
                  :class="i.esOverride ? 'border-warning' : 'border-line'"
                  :value="editando[i.itemId] ?? i.unidades"
                  :aria-label="`Cuántas ${i.producto.presentacionNombre} de ${i.producto.nombre}`"
                  @input="alEscribir(i.itemId, ($event.target as HTMLInputElement).value)"
                  @change="guardarUnidades(i)"
                  @keyup.enter="($event.target as HTMLInputElement).blur()"
                >
                <span class="w-20 text-left text-2xs text-ink-subtle">
                  {{ i.producto.presentacionNombre }}
                </span>
              </div>
              <div v-if="i.esOverride" class="mt-0.5 text-right text-2xs text-warning-subtle-fg">
                a mano ·
                <button type="button" class="underline" @click="volverASugerido(i.itemId)">
                  volver a {{ i.unidadesSugeridas }}
                </button>
              </div>
            </td>

            <td
              v-for="t in i.porTienda"
              :key="t.tiendaId"
              class="tabular px-4 py-2 text-right whitespace-nowrap"
              :class="
                t.tiendaId === i.tiendaMasBarataId && !i.sinPrecio
                  ? 'bg-primary-subtle font-semibold text-primary-subtle-fg'
                  : ''
              "
            >
              <template v-if="t.total !== null">
                {{ pesos(t.total) }}
                <button
                  type="button"
                  class="text-2xs hover:underline"
                  :class="precioEstaViejo(t.capturadoEn!) ? 'text-warning-subtle-fg' : 'text-ink-subtle'"
                  title="Ver de dónde salió este precio"
                  @click="verHistorial = { id: i.producto.id, nombre: i.producto.nombre }"
                >
                  {{ pesos(t.precioUnitario) }} c/u · {{ haceCuanto(t.capturadoEn) }}
                </button>
              </template>
              <button
                v-else
                type="button"
                class="text-ink-subtle hover:text-primary hover:underline"
                @click="capturando = { itemId: i.itemId, productoId: i.producto.id, tiendaId: t.tiendaId }; precioNuevo = null"
              >
                — poner
              </button>
            </td>

            <td class="px-4 py-2 text-center">
              <input
                type="checkbox"
                class="size-4 accent-primary"
                :checked="i.comprado"
                :aria-label="`Marcar ${i.producto.nombre} como comprado`"
                @change="actualizar(i.itemId, { comprado: ($event.target as HTMLInputElement).checked })"
              >
            </td>

            <td class="px-4 py-2">
              <div class="flex justify-end gap-1">
                <UiBoton
                  variante="fantasma"
                  tamano="sm"
                  :cargando="buscandoPrecios === i.producto.id"
                  @click="buscarPrecios(i.producto.id)"
                >
                  Buscar
                </UiBoton>
                <UiBoton
                  variante="fantasma"
                  tamano="sm"
                  class="al-pasar"
                  @click="quitar(i.itemId)"
                >
                  Quitar
                </UiBoton>
              </div>
            </td>
          </tr>
        </tbody>

        <tfoot>
          <tr class="regla-total font-semibold">
            <td class="px-4 py-3" colspan="3">Total</td>
            <td
              v-for="t in lista.porTienda"
              :key="t.tiendaId"
              class="tabular px-4 py-3 text-right whitespace-nowrap"
            >
              {{ pesos(t.total) }}
              <div v-if="t.parcial" class="text-2xs font-normal text-warning-subtle-fg">
                parcial · faltan {{ t.itemsSinPrecio }}
              </div>
            </td>
            <td colspan="2"></td>
          </tr>
        </tfoot>
      </UiTabla>
    </UiTarjeta>

    <HistorialPrecios
      v-if="verHistorial"
      :producto-id="verHistorial.id"
      :nombre="verHistorial.nombre"
      @cerrar="verHistorial = null"
      @cambio="refresh()"
    />

    <UiTarjeta v-if="capturando" titulo="Poner precio a mano">
      <form class="flex flex-wrap items-end gap-3" @submit.prevent="guardarPrecio">
        <p class="w-full text-sm text-ink-muted">
          {{ tiendaNombre(capturando.tiendaId) }} · precio de una
          {{ lista.items.find((i) => i.itemId === capturando!.itemId)?.producto.presentacionNombre }}
        </p>
        <UiCampo v-slot="{ id }" etiqueta="Precio" class="w-40">
          <UiEntrada :id="id" v-model="precioNuevo" type="number" min="1" />
        </UiCampo>
        <UiBoton type="submit" :disabled="!precioNuevo">Guardar</UiBoton>
        <UiBoton variante="fantasma" @click="capturando = null">Cancelar</UiBoton>
      </form>
    </UiTarjeta>

    <BandaBalance
      v-if="lista.items.length"
      :conceptos="lista.porTienda.map((t) => ({
        etiqueta: `Todo en ${tiendaNombre(t.tiendaId)}`,
        valor: t.total,
        nota: t.parcial ? `faltan ${t.itemsSinPrecio} precios` : undefined,
        incompleto: t.parcial
      }))"
      cierre-etiqueta="Comprando cada cosa donde esté más barata"
      :cierre-valor="lista.totalOptimo"
    >
      <div class="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <p>
          <span class="text-ink-muted">Según las tiendas que elegiste</span>
          <span class="cifra ml-2">{{ pesos(lista.totalEfectivo) }}</span>
        </p>
        <p v-if="lista.itemsSinNingunPrecio" class="text-warning-subtle-fg">
          {{ lista.itemsSinNingunPrecio }}
          {{ lista.itemsSinNingunPrecio === 1 ? 'producto no tiene' : 'productos no tienen' }}
          precio en ninguna tienda, así que no suman en ningún total.
        </p>
      </div>
    </BandaBalance>
  </div>
</template>
