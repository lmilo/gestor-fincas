<script setup lang="ts">
definePageMeta({ layout: 'app', middleware: 'auth' })
useHead({ title: 'Productos · Gestor de Fincas' })

const tipo = ref<'mercado' | 'licor'>('mercado')
const vista = ref<'productos' | 'catalogos'>('productos')

/** Los catálogos mezclan mercado y licor, así que necesitan todo el catálogo */
const { data: todos } = await useFetch('/api/productos', { key: 'productos-todos' })

const { data: lista, refresh } = await useFetch(() => `/api/productos?tipo=${tipo.value}`, {
  watch: [tipo]
})
const { data: listaTiendas } = await useFetch('/api/tiendas')

const editando = ref<number | null>(null)
const creando = ref(false)
const guardando = ref(false)
const errores = ref<Record<string, string>>({})
const capturando = ref<{ productoId: number; tiendaId: number } | null>(null)
const precioNuevo = ref<number | null>(null)

const vacio = () => ({
  nombre: '', tipo: tipo.value, categoria: '', unidadMedida: 'g' as 'g' | 'ml' | 'unidad',
  racionPorPersonaDia: 0, presentacionCantidad: 0, presentacionNombre: '', excluyeVegetarianos: false
})
const form = reactive(vacio())

/**
 * Si la persona ya escribio una racion, la sugerencia no se la pisa.
 *
 * Se vuelve a false al abrir el formulario limpio, no al guardar: el que crea
 * tres productos seguidos de la misma categoria espera que el tercero siga
 * proponiendole el valor.
 */
const racionTocada = ref(false)

/** De qué producto se está sacando la copia, para explicar qué hay que cambiar */
const duplicandoDe = ref<string | null>(null)

/** Las categorias que ya existen, para no acabar con «Proteinas» y «Proteínas» */
const categoriasUsadas = computed(() =>
  [...new Set((todos.value ?? []).map((p) => p.categoria))].sort((a, b) => a.localeCompare(b, 'es'))
)

function mediana(valores: number[]) {
  const orden = [...valores].sort((a, b) => a - b)
  const medio = Math.floor(orden.length / 2)
  return orden.length % 2 ? orden[medio]! : (orden[medio - 1]! + orden[medio]!) / 2
}

/**
 * Que racion proponer para la combinacion que se esta escribiendo.
 *
 * Sale de la mediana de lo que ya hay en el catalogo, no de una tabla escrita a
 * mano: el catalogo lleva las raciones que este grupo ya ajusto, y una tabla
 * fija se queda vieja en cuanto alguien cambia una. Mediana y no promedio
 * porque hay valores sueltos —un mezclador de 1000 g por persona— que
 * arrastrarian el promedio de su categoria.
 */
const racionSugerida = computed(() => {
  const cat = form.categoria.trim().toLowerCase()
  if (!cat) return null

  const delCatalogo = (todos.value ?? []).filter(
    (p) => p.categoria.toLowerCase() === cat && p.id !== editando.value
  )
  if (!delCatalogo.length) return null

  // Primero la misma unidad: 200 g de carne y 2 unidades de chorizo son
  // Proteínas las dos, y mezclarlas no dice nada
  const mismaUnidad = delCatalogo.filter((p) => p.unidadMedida === form.unidadMedida)
  if (!mismaUnidad.length) return null

  return {
    valor: mediana(mismaUnidad.map((p) => p.racionPorPersonaDia)),
    cuantos: mismaUnidad.length,
    categoria: mismaUnidad[0]!.categoria
  }
})

// Prellenar mientras no la hayan tocado. En edición nunca: ahí el valor
// guardado es una decisión que alguien tomó, no un campo en blanco.
watch(racionSugerida, (s) => {
  if (!s || racionTocada.value || editando.value) return
  form.racionPorPersonaDia = s.valor
})

const porCategoria = computed(() => {
  const g = new Map<string, NonNullable<typeof lista.value>>()
  for (const p of lista.value ?? []) {
    const acc = g.get(p.categoria) ?? []
    acc.push(p)
    g.set(p.categoria, acc)
  }
  return [...g.entries()]
})

const CLASE_TIENDA: Record<string, string> = {
  d1: 'text-tienda-d1',
  ara: 'text-tienda-ara',
  exito: 'text-tienda-exito'
}

function precioDe(p: any, tiendaId: number) {
  return p.precios.find((x: any) => x.tiendaId === tiendaId) ?? null
}

function abrirEdicion(p: any) {
  editando.value = p.id
  creando.value = false
  duplicandoDe.value = null
  Object.assign(form, {
    nombre: p.nombre, tipo: p.tipo, categoria: p.categoria, unidadMedida: p.unidadMedida,
    racionPorPersonaDia: p.racionPorPersonaDia, presentacionCantidad: p.presentacionCantidad,
    presentacionNombre: p.presentacionNombre, excluyeVegetarianos: p.excluyeVegetarianos
  })
}

/**
 * Abre el formulario con los datos de otro producto, para cambiar solo lo que
 * difiere: el empaque —botella de 750 y garrafa de 2000— o la referencia
 * —tapa azul y tapa roja—. Sin esto tocaba reescribir los seis campos a mano.
 */
function duplicar(p: any) {
  creando.value = true
  editando.value = null
  errores.value = {}
  // La ración ya viene decidida: no se le propone otra
  racionTocada.value = true
  Object.assign(form, {
    nombre: p.nombre,
    tipo: p.tipo,
    categoria: p.categoria,
    unidadMedida: p.unidadMedida,
    racionPorPersonaDia: p.racionPorPersonaDia,
    presentacionCantidad: p.presentacionCantidad,
    presentacionNombre: p.presentacionNombre,
    excluyeVegetarianos: p.excluyeVegetarianos
  })
  duplicandoDe.value = p.nombre
}

async function guardar() {
  errores.value = {}
  guardando.value = true
  try {
    if (editando.value) {
      await $fetch(`/api/productos/${editando.value}`, { method: 'PATCH', body: form })
    } else {
      await $fetch('/api/productos', { method: 'POST', body: form })
    }
    editando.value = null
    creando.value = false
    duplicandoDe.value = null
    racionTocada.value = false
    Object.assign(form, vacio())
    await refresh()
  } catch (e: any) {
    const campos = camposConError(e)
    errores.value = campos
    if (!Object.keys(campos).length) errores.value.nombre = mensajeError(e, 'No se pudo guardar')
  } finally {
    guardando.value = false
  }
}

async function archivar(id: number) {
  await $fetch(`/api/productos/${id}`, { method: 'DELETE' })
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
</script>

<template>
  <div class="flex flex-col gap-6">
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 class="font-display text-2xl">Productos</h1>
        <p class="mt-1 text-sm text-ink-muted">
          Las raciones que ves aquí son las que usan todos los paseos. Ajústalas si tu grupo come
          distinto.
        </p>
      </div>
      <div class="flex flex-wrap gap-2">
        <div class="flex rounded-[--radius-sm] border border-line p-0.5">
          <button
            v-for="v in (['productos', 'catalogos'] as const)"
            :key="v"
            type="button"
            class="rounded-[--radius-sm] px-3 py-1 text-xs capitalize transicion-suave"
            :class="vista === v ? 'bg-sunken font-medium' : 'text-ink-muted'"
            @click="vista = v"
          >
            {{ v === 'catalogos' ? 'Catálogos' : 'Productos' }}
          </button>
        </div>
        <div v-if="vista === 'productos'" class="flex rounded-[--radius-sm] border border-line p-0.5">
          <button
            v-for="t in (['mercado', 'licor'] as const)"
            :key="t"
            type="button"
            class="rounded-[--radius-sm] px-3 py-1 text-xs capitalize transicion-suave"
            :class="tipo === t ? 'bg-sunken font-medium' : 'text-ink-muted'"
            @click="tipo = t"
          >
            {{ t }}
          </button>
        </div>
        <UiBoton
          v-if="vista === 'productos'"
          @click="creando = !creando; editando = null; racionTocada = false; duplicandoDe = null; Object.assign(form, vacio())"
        >
          {{ creando ? 'Cancelar' : 'Nuevo producto' }}
        </UiBoton>
      </div>
    </div>

    <GestorCatalogos v-if="vista === 'catalogos'" :productos="todos ?? []" />

    <template v-else>
    <UiTarjeta
      v-if="creando || editando"
      :titulo="editando ? 'Editar producto' : duplicandoDe ? `Copia de ${duplicandoDe}` : 'Nuevo producto'"
    >
      <p v-if="duplicandoDe" class="mb-3 text-xs text-ink-muted">
        Cambia el empaque para tener el mismo producto en otra presentación, o el nombre para una
        referencia distinta. Igual en las dos cosas no se puede guardar.
      </p>
      <form class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" @submit.prevent="guardar">
        <UiCampo v-slot="{ id, invalido }" etiqueta="Nombre" :error="errores.nombre" requerido>
          <UiEntrada :id="id" v-model="form.nombre" :invalido="invalido" />
        </UiCampo>
        <UiCampo v-slot="{ id }" etiqueta="Categoría" requerido>
          <UiEntrada :id="id" v-model="form.categoria" placeholder="Proteínas" lista="categorias-usadas" />
          <datalist id="categorias-usadas">
            <option v-for="c in categoriasUsadas" :key="c" :value="c" />
          </datalist>
        </UiCampo>
        <UiCampo v-slot="{ id }" etiqueta="Unidad">
          <UiSelect :id="id" v-model="form.unidadMedida">
            <option value="g">Gramos</option>
            <option value="ml">Mililitros</option>
            <option value="unidad">Unidades</option>
          </UiSelect>
        </UiCampo>
        <UiCampo v-slot="{ id }" etiqueta="Tipo">
          <UiSelect :id="id" v-model="form.tipo">
            <option value="mercado">Mercado</option>
            <option value="licor">Licor</option>
          </UiSelect>
        </UiCampo>
        <UiCampo
          v-slot="{ id, invalido }"
          etiqueta="Ración por persona/día"
          :error="errores.racionPorPersonaDia"
          requerido
        >
          <UiEntrada
            :id="id"
            v-model="form.racionPorPersonaDia"
            :invalido="invalido"
            type="number"
            step="0.001"
            min="0"
            @input="racionTocada = true"
          />
          <p v-if="racionSugerida && !editando" class="mt-1 text-2xs text-ink-subtle">
            <template v-if="racionTocada">
              En {{ racionSugerida.categoria }} lo típico son
              {{ racionSugerida.valor }} {{ form.unidadMedida }}
              <button
                type="button"
                class="text-primary hover:underline"
                @click="form.racionPorPersonaDia = racionSugerida.valor; racionTocada = false"
              >
                usar ese
              </button>
            </template>
            <template v-else>
              Sugerido por {{ racionSugerida.cuantos }}
              {{ racionSugerida.cuantos === 1 ? 'producto' : 'productos' }} de
              {{ racionSugerida.categoria }} en {{ form.unidadMedida }}
            </template>
          </p>
        </UiCampo>
        <UiCampo v-slot="{ id }" etiqueta="Cuánto trae el empaque" requerido>
          <UiEntrada :id="id" v-model="form.presentacionCantidad" type="number" step="0.001" min="0" />
        </UiCampo>
        <UiCampo v-slot="{ id }" etiqueta="Cómo se llama el empaque" requerido>
          <UiEntrada :id="id" v-model="form.presentacionNombre" placeholder="bolsa 500 g" />
        </UiCampo>
        <div class="flex items-end pb-2">
          <label class="flex items-center gap-2 text-sm">
            <input v-model="form.excluyeVegetarianos" type="checkbox" class="accent-primary">
            No cuenta para vegetarianos
          </label>
        </div>
        <div class="flex items-end gap-2">
          <UiBoton type="submit" :cargando="guardando">Guardar</UiBoton>
          <UiBoton variante="fantasma" @click="creando = false; editando = null">Cancelar</UiBoton>
        </div>
      </form>
    </UiTarjeta>

    <UiTarjeta v-if="capturando" titulo="Poner precio">
      <form class="flex flex-wrap items-end gap-3" @submit.prevent="guardarPrecio">
        <p class="w-full text-sm text-ink-muted">
          {{ listaTiendas?.find((t) => t.id === capturando!.tiendaId)?.nombre }} ·
          {{ lista?.find((p) => p.id === capturando!.productoId)?.presentacionNombre }}
        </p>
        <UiCampo v-slot="{ id }" etiqueta="Precio" class="w-40">
          <UiEntrada :id="id" v-model="precioNuevo" type="number" min="1" />
        </UiCampo>
        <UiBoton type="submit" :disabled="!precioNuevo">Guardar</UiBoton>
        <UiBoton variante="fantasma" @click="capturando = null">Cancelar</UiBoton>
      </form>
    </UiTarjeta>

    <UiTarjeta sin-relleno>
      <UiTabla>
        <thead>
          <tr class="border-b border-line bg-sunken text-xs tracking-wide text-ink-muted uppercase">
            <th class="px-4 py-2.5 text-left font-medium">Producto</th>
            <th class="px-4 py-2.5 text-center font-medium">Ración/persona/día</th>
            <th class="px-4 py-2.5 text-left font-medium">Presentación</th>
            <th
              v-for="t in listaTiendas"
              :key="t.id"
              class="px-4 py-2.5 text-center font-medium"
              :class="CLASE_TIENDA[t.slug]"
            >
              {{ t.nombre }}
            </th>
            <th class="px-4 py-2.5"></th>
          </tr>
        </thead>
        <tbody v-for="[categoria, items] in porCategoria" :key="categoria">
          <tr>
            <td :colspan="4 + (listaTiendas?.length ?? 0)" class="bg-sunken/60 px-4 py-1.5 text-2xs tracking-wide text-ink-subtle uppercase">
              {{ categoria }}
            </td>
          </tr>
          <tr v-for="p in items" :key="p.id" class="border-b border-line transicion-suave hover:bg-sunken">
            <td class="px-4 py-2">
              {{ p.nombre }}
              <UiInsignia v-if="p.excluyeVegetarianos" class="ml-1">sin veg.</UiInsignia>
            </td>
            <td class="tabular px-4 py-2 text-center whitespace-nowrap">
              {{ p.racionPorPersonaDia }} {{ p.unidadMedida }}
            </td>
            <td class="px-4 py-2 text-ink-muted">{{ p.presentacionNombre }}</td>
            <td v-for="t in listaTiendas" :key="t.id" class="tabular px-4 py-2 text-center whitespace-nowrap">
              <template v-if="precioDe(p, t.id)">
                {{ pesos(precioDe(p, t.id).valor) }}
                <div
                  class="text-2xs"
                  :class="precioEstaViejo(precioDe(p, t.id).capturadoEn) ? 'text-warning-subtle-fg' : 'text-ink-subtle'"
                >
                  {{ haceCuanto(precioDe(p, t.id).capturadoEn) }}
                </div>
              </template>
              <button
                v-else
                type="button"
                class="text-ink-subtle hover:text-primary hover:underline"
                @click="capturando = { productoId: p.id, tiendaId: t.id }; precioNuevo = null"
              >
                — poner
              </button>
            </td>
            <td class="px-4 py-2">
              <div class="flex justify-end gap-1">
                <UiBoton variante="fantasma" tamano="sm" @click="abrirEdicion(p)">Editar</UiBoton>
                <UiBoton variante="fantasma" tamano="sm" @click="duplicar(p)">Duplicar</UiBoton>
                <UiBoton variante="fantasma" tamano="sm" @click="archivar(p.id)">Archivar</UiBoton>
              </div>
            </td>
          </tr>
        </tbody>
      </UiTabla>
    </UiTarjeta>
    </template>
  </div>
</template>
