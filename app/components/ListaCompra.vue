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
const verHistorial = ref<{ id: number; nombre: string } | null>(null)

/** Qué producto tiene el modal de detalles abierto */
const verDetalle = ref<number | null>(null)

/**
 * Precio que se está escribiendo dentro de la tabla, por celda.
 *
 * El formulario vivia en una tarjeta al final de la pagina: con sesenta
 * productos habia que bajar hasta el fondo para escribir un numero que se ve
 * arriba, y volver a buscar la fila. Se escribe donde se lee.
 */
const precioEnCelda = ref<{ itemId: number; productoId: number; tiendaId: number } | null>(null)
const precioNuevo = ref<number | null>(null)
const guardandoPrecio = ref(false)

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

/**
 * Nombres que aparecen mas de una vez en la lista.
 *
 * Un mismo producto puede existir en varios empaques —«Aguardiente» en botella y
 * en garrafa— y son filas distintas para el motor: cada una suma su racion. Meter
 * las dos duplica el consumo por persona sin que nadie lo note hasta que compran
 * de mas. No se bloquea porque a veces si se compran las dos, pero se dice.
 */
const nombresRepetidos = computed(() => {
  const cuenta = new Map<string, number>()
  for (const i of lista.value?.items ?? []) {
    cuenta.set(i.producto.nombre, (cuenta.get(i.producto.nombre) ?? 0) + 1)
  }
  return new Set([...cuenta].filter(([, n]) => n > 1).map(([nombre]) => nombre))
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

function editarPrecio(item: any, tiendaId: number, actual: number | null) {
  precioEnCelda.value = { itemId: item.itemId, productoId: item.producto.id, tiendaId }
  precioNuevo.value = actual
}

async function guardarPrecio() {
  if (!precioEnCelda.value || !precioNuevo.value) return
  guardandoPrecio.value = true
  try {
    await $fetch(`/api/productos/${precioEnCelda.value.productoId}/precios`, {
      method: 'POST',
      body: { tiendaId: precioEnCelda.value.tiendaId, valor: precioNuevo.value, origen: 'manual' }
    })
    precioEnCelda.value = null
    precioNuevo.value = null
    await refresh()
  } finally {
    guardandoPrecio.value = false
  }
}

/** El item que tiene el modal abierto, ya resuelto contra la lista fresca */
const detalleAbierto = computed(
  () => lista.value?.items.find((i) => i.itemId === verDetalle.value) ?? null
)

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
      :nombre="tipo === 'licor' ? 'licor' : 'mercado'"
      :nota="`${lista.itemsComprados} de ${lista.items.length} productos`"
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
            <th class="px-4 py-2.5 text-center font-medium">La cuenta da</th>
            <th class="px-4 py-2.5 text-center font-medium">Comprar</th>
            <th
              v-for="t in lista.tiendas"
              :key="t.id"
              class="px-4 py-2.5 text-center font-medium"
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
              <div
                v-if="nombresRepetidos.has(i.producto.nombre)"
                class="text-2xs text-warning-subtle-fg"
                :title="`Hay más de un ${i.producto.nombre} en esta lista y cada uno suma su ración`"
              >
                otro {{ i.producto.nombre }} en la lista · la cuenta suma los dos
              </div>
            </td>

            <!-- La cuenta por raciones es una referencia, no una orden: informa
                 cuánto daría el cálculo para que decidir sea fácil. -->
            <td class="tabular px-4 py-2 text-center whitespace-nowrap text-ink-muted">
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
              <div class="flex items-center justify-center gap-1.5">
                <input
                  type="number"
                  min="0"
                  step="1"
                  inputmode="numeric"
                  class="campo clay-hundido tabular h-8 w-16 rounded-(--radius-sm) border bg-sunken px-2 text-center text-sm font-semibold text-ink focus:border-primary focus:outline-none focus:ring-3 focus:ring-primary/20"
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
              <div v-if="i.esOverride" class="mt-0.5 text-center text-2xs text-warning-subtle-fg">
                a mano ·
                <button type="button" class="underline" @click="volverASugerido(i.itemId)">
                  volver a {{ i.unidadesSugeridas }}
                </button>
              </div>
            </td>

            <td
              v-for="t in i.porTienda"
              :key="t.tiendaId"
              class="tabular px-4 py-2 text-center whitespace-nowrap"
              :class="
                t.tiendaId === i.tiendaMasBarataId && !i.sinPrecio
                  ? 'bg-primary-subtle font-semibold text-primary-subtle-fg'
                  : ''
              "
            >
              <!-- Escribir el precio donde se lee. Enter guarda, Escape cancela:
                   estando en el supermercado con una mano en el carrito, un
                   formulario aparte al final de la pagina no se usa. -->
              <form
                v-if="precioEnCelda?.itemId === i.itemId && precioEnCelda?.tiendaId === t.tiendaId"
                class="flex items-center justify-center gap-1"
                @submit.prevent="guardarPrecio"
              >
                <input
                  v-model="precioNuevo"
                  type="number"
                  min="1"
                  inputmode="numeric"
                  autofocus
                  class="campo clay-hundido tabular h-8 w-24 rounded-(--radius-sm) border border-primary bg-sunken px-2 text-center text-sm text-ink focus:outline-none focus:ring-3 focus:ring-primary/20"
                  :aria-label="`Precio de ${i.producto.nombre} en ${tiendaNombre(t.tiendaId)}`"
                  @keyup.escape="precioEnCelda = null"
                  @blur="guardarPrecio()"
                >
              </form>

              <template v-else-if="t.total !== null">
                <button
                  type="button"
                  class="tabular hover:underline"
                  title="Cambiar este precio"
                  @click="editarPrecio(i, t.tiendaId, t.precioUnitario)"
                >
                  {{ pesos(t.total) }}
                </button>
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
                @click="editarPrecio(i, t.tiendaId, null)"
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
                <UiBoton variante="fantasma" tamano="sm" @click="verDetalle = i.itemId">
                  Detalles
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
              class="tabular px-4 py-3 text-center whitespace-nowrap"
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

    <DetalleProducto
      v-if="detalleAbierto"
      :key="detalleAbierto.itemId"
      :item="detalleAbierto"
      :tiendas="lista.tiendas"
      :dias-consumo="lista.diasConsumo"
      :personas-totales="personas"
      :paseo-id="paseoId"
      @cambio="refresh()"
      @cerrar="verDetalle = null"
    />

    <HistorialPrecios
      v-if="verHistorial"
      :producto-id="verHistorial.id"
      :nombre="verHistorial.nombre"
      @cerrar="verHistorial = null"
      @cambio="refresh()"
    />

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
