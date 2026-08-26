<script setup lang="ts">
/**
 * Todo lo de un producto de la lista, sin salir de la fila.
 *
 * Antes «Buscar» soltaba los resultados en una tarjeta al final de la página y
 * poner un precio a mano abría otra: con sesenta productos en la lista había que
 * scrollear hasta abajo, escribir, y volver a buscar dónde iba uno. Aquí entra
 * todo lo que se necesita decidir de ese producto: de dónde sale la cantidad,
 * qué cuesta en cada tienda, y las dos formas de poner un precio.
 *
 * Va en un <dialog> nativo y no en una tarjeta: el modal se lleva el foco, se
 * cierra con Escape y escapa de cualquier contenedor con overflow, que es
 * justamente lo que rompe a los popups metidos dentro de una tabla con scroll.
 */
const { item, tiendas, diasConsumo, personasTotales, paseoId } = defineProps<{
  item: any
  tiendas: { id: number; nombre: string; slug: string; soportaScraping: boolean }[]
  diasConsumo: number
  /** Confirmados del paseo, para explicar cuándo un producto cuenta a menos gente */
  personasTotales: number
  /** Para que la copia entre de una a esta lista y no toque ir a buscarla */
  paseoId: number
}>()
const emit = defineEmits<{ cerrar: []; cambio: [] }>()

const dialogo = ref<HTMLDialogElement | null>(null)

const editandoTienda = ref<number | null>(null)
const precioNuevo = ref<number | null>(null)
const guardando = ref(false)
const buscando = ref(false)
/**
 * Que se le pide a las tiendas. Arranca con el nombre del producto y se puede
 * cambiar: «Aguardiente» es generico y Exito devuelve veinte antes de llegar al
 * que uno queria; «antioqueño garrafa» lo saca de primero.
 */
const termino = ref(item.producto.nombre)
const candidatos = ref<any[] | null>(null)
const estadoTiendas = ref<any[] | null>(null)
const error = ref<string | null>(null)

onMounted(() => dialogo.value?.showModal())

const CLASE_TIENDA: Record<string, string> = {
  d1: 'text-tienda-d1',
  ara: 'text-tienda-ara',
  exito: 'text-tienda-exito'
}

const tienda = (id: number) => tiendas.find((t) => t.id === id)
const nombreTienda = (id: number) => tienda(id)?.nombre ?? ''

/** Cuántos de los confirmados no cuentan para este producto, y por qué */
const excluidos = computed(() => personasTotales - item.personas)

const hayScraping = computed(() => tiendas.some((t) => t.soportaScraping))

/**
 * Sacar otra version de este producto sin salir de la lista.
 *
 * Estando armando el mercado uno ve «Aguardiente botella 750» y quiere tambien
 * la garrafa, o la tapa roja ademas de la azul. Mandarlo al catalogo general a
 * crearlo y despues volver a buscarlo aqui es el camino largo: la copia se crea
 * y entra a esta lista de una.
 *
 * Solo se piden los tres campos que distinguen una copia. La racion, la
 * categoria y el tipo se heredan: son el mismo trago, cambia el envase.
 */
const duplicando = ref(false)
const copia = reactive({ nombre: '', presentacionCantidad: 0, presentacionNombre: '' })

function abrirDuplicado() {
  duplicando.value = true
  error.value = null
  Object.assign(copia, {
    nombre: item.producto.nombre,
    presentacionCantidad: item.producto.presentacionCantidad,
    presentacionNombre: item.producto.presentacionNombre
  })
}

async function guardarCopia() {
  guardando.value = true
  error.value = null
  try {
    const nuevo = await $fetch<any>('/api/productos', {
      method: 'POST',
      body: {
        nombre: copia.nombre.trim(),
        tipo: item.producto.tipo,
        categoria: item.producto.categoria,
        unidadMedida: item.producto.unidadMedida,
        racionPorPersonaDia: item.producto.racionPorPersonaDia,
        presentacionCantidad: copia.presentacionCantidad,
        presentacionNombre: copia.presentacionNombre.trim(),
        excluyeVegetarianos: item.producto.excluyeVegetarianos
      }
    })

    await $fetch(`/api/paseos/${paseoId}/items`, {
      method: 'POST',
      body: { productoId: nuevo.id }
    })

    duplicando.value = false
    emit('cambio')
    dialogo.value?.close()
  } catch (e) {
    error.value = mensajeError(e, 'No pudimos crear la copia.')
  } finally {
    guardando.value = false
  }
}

/** La copia tiene que diferenciarse en algo, si no choca contra el único */
const copiaEsIgual = computed(
  () =>
    copia.nombre.trim() === item.producto.nombre &&
    copia.presentacionNombre.trim() === item.producto.presentacionNombre
)

function abrirEdicion(tiendaId: number) {
  editandoTienda.value = tiendaId
  precioNuevo.value = item.porTienda.find((t: any) => t.tiendaId === tiendaId)?.precioUnitario ?? null
  error.value = null
}

async function guardarPrecio() {
  if (!editandoTienda.value || !precioNuevo.value) return
  guardando.value = true
  error.value = null
  try {
    await $fetch(`/api/productos/${item.producto.id}/precios`, {
      method: 'POST',
      body: { tiendaId: editandoTienda.value, valor: precioNuevo.value, origen: 'manual' }
    })
    editandoTienda.value = null
    precioNuevo.value = null
    emit('cambio')
  } catch (e) {
    error.value = mensajeError(e, 'No pudimos guardar ese precio.')
  } finally {
    guardando.value = false
  }
}

async function buscar() {
  if (termino.value.trim().length < 2) return
  buscando.value = true
  candidatos.value = null
  error.value = null
  try {
    const r = await $fetch<any>(`/api/productos/${item.producto.id}/buscar-precios`, {
      method: 'POST',
      body: { termino: termino.value.trim() }
    })
    candidatos.value = r.resultados
    estadoTiendas.value = r.tiendas
  } catch (e) {
    error.value = mensajeError(e, 'La búsqueda falló.')
  } finally {
    buscando.value = false
  }
}

async function usarCandidato(c: any) {
  guardando.value = true
  try {
    await $fetch(`/api/productos/${item.producto.id}/precios`, {
      method: 'POST',
      body: { tiendaId: c.tiendaId, valor: c.valor, urlOrigen: c.url, origen: 'scraping' }
    })
    candidatos.value = null
    estadoTiendas.value = null
    emit('cambio')
  } finally {
    guardando.value = false
  }
}
</script>

<template>
  <dialog
    ref="dialogo"
    class="modal clay-alto w-[min(38rem,calc(100vw-2rem))] rounded-(--radius-clay) border border-line/60 bg-surface p-0 text-ink backdrop:bg-black/55"
    @close="emit('cerrar')"
    @cancel.prevent="dialogo?.close()"
  >
    <div class="flex items-start justify-between gap-4 border-b border-line/70 px-5 py-4">
      <div>
        <h2 class="text-lg font-medium">{{ item.producto.nombre }}</h2>
        <p class="text-xs text-ink-muted">
          {{ item.producto.categoria }} · {{ item.producto.presentacionNombre }}
        </p>
      </div>
      <div class="flex shrink-0 gap-1">
        <UiBoton variante="fantasma" tamano="sm" @click="abrirDuplicado">Duplicar</UiBoton>
        <UiBoton variante="fantasma" tamano="sm" @click="dialogo?.close()">Cerrar</UiBoton>
      </div>
    </div>

    <div class="flex flex-col gap-5 px-5 py-4">
      <!-- De dónde sale la cantidad. El número solo no convence a nadie: puesto
           como cuenta se puede discutir, y discutirlo es lo que hace que
           alguien ajuste la ración en vez de sobrescribir la cantidad. -->
      <section v-if="duplicando" class="rounded-(--radius-sm) border border-primary/40 bg-sunken p-3">
        <h3 class="mb-1 text-2xs tracking-wide text-ink-subtle uppercase">Otra versión de este producto</h3>
        <p class="mb-3 text-xs text-ink-muted">
          Cambia el empaque para otra presentación, o el nombre para otra referencia. Se queda con
          la ración de {{ item.producto.racionPorPersonaDia }} {{ item.producto.unidadMedida }} y
          entra a esta lista.
        </p>

        <form class="flex flex-col gap-3" @submit.prevent="guardarCopia">
          <div class="grid gap-3 sm:grid-cols-3">
            <UiCampo v-slot="{ id }" etiqueta="Nombre" class="sm:col-span-3">
              <UiEntrada :id="id" v-model="copia.nombre" />
            </UiCampo>
            <UiCampo v-slot="{ id }" :etiqueta="`Cuánto trae (${item.producto.unidadMedida})`">
              <UiEntrada :id="id" v-model="copia.presentacionCantidad" type="number" min="0" step="0.001" />
            </UiCampo>
            <UiCampo v-slot="{ id }" etiqueta="Cómo se llama el empaque" class="sm:col-span-2">
              <UiEntrada :id="id" v-model="copia.presentacionNombre" placeholder="garrafa 2000 ml" />
            </UiCampo>
          </div>

          <p v-if="copiaEsIgual" class="text-xs text-warning-subtle-fg">
            Cambia el nombre o el empaque: igual en las dos cosas sería el mismo producto.
          </p>

          <div class="flex gap-2">
            <UiBoton
              type="submit"
              tamano="sm"
              :cargando="guardando"
              :disabled="copiaEsIgual || !copia.nombre.trim() || !copia.presentacionNombre.trim()"
            >
              Crear y agregar a la lista
            </UiBoton>
            <UiBoton variante="fantasma" tamano="sm" @click="duplicando = false">Cancelar</UiBoton>
          </div>
        </form>
      </section>

      <section>
        <h3 class="mb-2 text-2xs tracking-wide text-ink-subtle uppercase">De dónde sale la cantidad</h3>
        <p class="tabular text-sm">
          {{ item.producto.racionPorPersonaDia }} {{ item.producto.unidadMedida }} por persona al día
          <span class="text-ink-subtle">×</span>
          {{ item.personas }} {{ item.personas === 1 ? 'persona' : 'personas' }}
          <span class="text-ink-subtle">×</span>
          {{ diasConsumo }} {{ diasConsumo === 1 ? 'día' : 'días' }}
          <span class="text-ink-subtle">=</span>
          <strong>{{ cantidad(item.cantidadSugerida, item.producto.unidadMedida) }}</strong>
        </p>
        <p class="mt-1 tabular text-sm">
          <!-- «que trae cada empaque» y no el nombre de la presentación: ese ya
               lleva la cantidad dentro y salía «450 g que trae cada crema 450 g» -->
          entre {{ cantidad(item.producto.presentacionCantidad, item.producto.unidadMedida) }}
          que trae cada empaque
          <span class="text-ink-subtle">=</span>
          <strong>{{ item.unidadesSugeridas }} × {{ item.producto.presentacionNombre }}</strong>
          <span class="text-2xs text-ink-subtle">· redondeado para arriba, media bolsa no se compra</span>
        </p>
        <p v-if="excluidos > 0" class="mt-1.5 text-xs text-ink-muted">
          Cuenta para {{ item.personas }} de {{ personasTotales }}:
          {{ item.producto.tipo === 'licor'
            ? 'los demás no toman'
            : 'los demás son vegetarianos o veganos y este producto los excluye' }}.
        </p>
        <p v-if="item.esOverride" class="mt-1.5 text-xs text-warning-subtle-fg">
          Vas a comprar {{ item.unidades }} a mano, no las {{ item.unidadesSugeridas }} de la cuenta.
        </p>
      </section>

      <section>
        <h3 class="mb-2 text-2xs tracking-wide text-ink-subtle uppercase">Precio en cada tienda</h3>

        <form v-if="hayScraping" class="mb-3 flex items-end gap-2" @submit.prevent="buscar">
          <UiCampo v-slot="{ id }" etiqueta="Buscar en las tiendas" class="flex-1">
            <UiEntrada
              :id="id"
              v-model="termino"
              placeholder="antioqueño garrafa"
              @keyup.enter="buscar"
            />
          </UiCampo>
          <UiBoton type="submit" :cargando="buscando" :disabled="termino.trim().length < 2">
            Buscar
          </UiBoton>
        </form>

        <ul class="flex flex-col divide-y divide-(--line) border-y border-line">
          <li v-for="t in item.porTienda" :key="t.tiendaId" class="flex flex-col gap-2 py-2.5">
            <div class="flex items-center justify-between gap-3">
              <span class="text-sm font-medium" :class="CLASE_TIENDA[tienda(t.tiendaId)?.slug ?? '']">
                {{ nombreTienda(t.tiendaId) }}
              </span>

              <div class="flex items-center gap-3">
                <template v-if="t.precioUnitario !== null">
                  <span class="tabular text-sm">
                    {{ pesos(t.total) }}
                    <span class="text-2xs text-ink-subtle">
                      {{ pesos(t.precioUnitario) }} c/u · {{ haceCuanto(t.capturadoEn) }}
                    </span>
                  </span>
                  <UiInsignia v-if="t.tiendaId === item.tiendaMasBarataId" tono="exito">
                    la más barata
                  </UiInsignia>
                </template>
                <span v-else class="text-sm text-ink-subtle">sin precio</span>

                <UiBoton variante="fantasma" tamano="sm" @click="abrirEdicion(t.tiendaId)">
                  {{ t.precioUnitario === null ? 'Poner' : 'Cambiar' }}
                </UiBoton>
              </div>
            </div>

            <form
              v-if="editandoTienda === t.tiendaId"
              class="flex flex-wrap items-end gap-2"
              @submit.prevent="guardarPrecio"
            >
              <UiCampo v-slot="{ id }" :etiqueta="`Precio de una ${item.producto.presentacionNombre}`" class="w-52">
                <UiEntrada :id="id" v-model="precioNuevo" type="number" min="1" />
              </UiCampo>
              <UiBoton type="submit" tamano="sm" :cargando="guardando" :disabled="!precioNuevo">
                Guardar
              </UiBoton>
              <UiBoton variante="fantasma" tamano="sm" @click="editandoTienda = null">Cancelar</UiBoton>
            </form>
          </li>
        </ul>

        <p v-if="error" class="aviso mt-2 rounded-(--radius-sm) border px-3 py-2 text-xs">
          {{ error }}
        </p>

        <div v-if="candidatos" class="mt-3">
          <p v-if="!candidatos.length" class="text-sm text-ink-muted">
            Nada con «{{ termino }}». Prueba con menos palabras o más específicas, o ponle el precio
            a mano.
          </p>
          <ul v-else class="flex flex-col gap-1.5">
            <li
              v-for="(c, k) in candidatos"
              :key="k"
              class="flex items-center justify-between gap-3 rounded-(--radius-sm) border border-line px-3 py-2"
            >
              <div class="min-w-0">
                <p class="truncate text-sm">
                  {{ c.nombre }}
                  <!-- El nombre que devuelve la tienda no siempre alcanza para
                       saber si es el producto: «Aguardiente amarillo (1000 ml)»
                       puede ser cualquiera de tres. Verlo en la tienda antes de
                       guardarle el precio evita meter uno que no era. -->
                  <a
                    v-if="c.url"
                    :href="c.url"
                    target="_blank"
                    rel="noopener"
                    class="text-2xs whitespace-nowrap text-primary hover:underline"
                  >
                    ver en la tienda ↗
                  </a>
                </p>
                <p class="text-2xs text-ink-subtle">
                  {{ nombreTienda(c.tiendaId) }} · {{ pesos(c.valor) }}
                </p>
              </div>
              <UiBoton tamano="sm" :cargando="guardando" @click="usarCandidato(c)">Usar</UiBoton>
            </li>
          </ul>
          <p v-if="estadoTiendas?.some((t: any) => t.error)" class="mt-2 text-2xs text-ink-subtle">
            {{ estadoTiendas.filter((t: any) => t.error).map((t: any) => `${nombreTienda(t.tiendaId)}: ${t.error}`).join(' · ') }}
          </p>
        </div>
      </section>
    </div>
  </dialog>
</template>
