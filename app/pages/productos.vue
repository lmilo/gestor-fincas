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
  Object.assign(form, {
    nombre: p.nombre, tipo: p.tipo, categoria: p.categoria, unidadMedida: p.unidadMedida,
    racionPorPersonaDia: p.racionPorPersonaDia, presentacionCantidad: p.presentacionCantidad,
    presentacionNombre: p.presentacionNombre, excluyeVegetarianos: p.excluyeVegetarianos
  })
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
          @click="creando = !creando; editando = null; Object.assign(form, vacio())"
        >
          {{ creando ? 'Cancelar' : 'Nuevo producto' }}
        </UiBoton>
      </div>
    </div>

    <GestorCatalogos v-if="vista === 'catalogos'" :productos="todos ?? []" />

    <template v-else>
    <UiTarjeta v-if="creando || editando" :titulo="editando ? 'Editar producto' : 'Nuevo producto'">
      <form class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" @submit.prevent="guardar">
        <UiCampo v-slot="{ id, invalido }" etiqueta="Nombre" :error="errores.nombre" requerido>
          <UiEntrada :id="id" v-model="form.nombre" :invalido="invalido" />
        </UiCampo>
        <UiCampo v-slot="{ id }" etiqueta="Categoría" requerido>
          <UiEntrada :id="id" v-model="form.categoria" placeholder="Proteínas" />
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
          <UiEntrada :id="id" v-model="form.racionPorPersonaDia" :invalido="invalido" type="number" step="0.001" min="0" />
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
            <th class="px-4 py-2.5 text-right font-medium">Ración/persona/día</th>
            <th class="px-4 py-2.5 text-left font-medium">Presentación</th>
            <th
              v-for="t in listaTiendas"
              :key="t.id"
              class="px-4 py-2.5 text-right font-medium"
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
            <td class="tabular px-4 py-2 text-right whitespace-nowrap">
              {{ p.racionPorPersonaDia }} {{ p.unidadMedida }}
            </td>
            <td class="px-4 py-2 text-ink-muted">{{ p.presentacionNombre }}</td>
            <td v-for="t in listaTiendas" :key="t.id" class="tabular px-4 py-2 text-right whitespace-nowrap">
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
