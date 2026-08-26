<script setup lang="ts">
/**
 * Catálogos temáticos: colecciones de productos con nombre.
 *
 * Existen porque "traer el catálogo completo" mete sesenta y seis productos y
 * después hay que quitar cuarenta a mano. Un paseo de asado no necesita lenteja,
 * y una finca con todo puesto no necesita papel higiénico.
 *
 * Los de fábrica se ven pero no se editan: son el punto de partida de todo el
 * mundo, y si alguien los cambia se los cambia a los demás. Para hacer una
 * variante propia hay un botón que los duplica.
 */
const { productos } = defineProps<{ productos: any[] }>()

const { data: catalogos, refresh } = await useFetch('/api/catalogos', { key: 'catalogos' })

const editando = ref<number | 'nuevo' | null>(null)
const guardando = ref(false)
const error = ref<string | null>(null)
const errores = ref<Record<string, string>>({})

const form = reactive({ nombre: '', descripcion: '', productoIds: [] as number[] })

/** Los productos agrupados, para que elegir no sea recorrer una lista de 66 */
const porCategoria = computed(() => {
  const g = new Map<string, any[]>()
  for (const p of productos) {
    const clave = `${p.tipo === 'licor' ? 'Licor' : 'Mercado'} · ${p.categoria}`
    const acc = g.get(clave) ?? []
    acc.push(p)
    g.set(clave, acc)
  }
  return [...g.entries()].sort(([a], [b]) => a.localeCompare(b, 'es'))
})

function abrirNuevo(desde?: any) {
  editando.value = 'nuevo'
  error.value = null
  errores.value = {}
  Object.assign(form, {
    // Duplicar un catálogo de fábrica es la forma de hacerse una variante propia
    nombre: desde ? `${desde.nombre} (mi versión)` : '',
    descripcion: desde?.descripcion ?? '',
    productoIds: desde ? [...desde.productoIds] : []
  })
}

function abrirEdicion(c: any) {
  editando.value = c.id
  error.value = null
  errores.value = {}
  Object.assign(form, {
    nombre: c.nombre,
    descripcion: c.descripcion ?? '',
    productoIds: [...c.productoIds]
  })
}

function alternar(id: number) {
  form.productoIds = form.productoIds.includes(id)
    ? form.productoIds.filter((x) => x !== id)
    : [...form.productoIds, id]
}

function alternarCategoria(items: any[]) {
  const ids = items.map((p) => p.id)
  const todos = ids.every((id) => form.productoIds.includes(id))
  form.productoIds = todos
    ? form.productoIds.filter((id) => !ids.includes(id))
    : [...new Set([...form.productoIds, ...ids])]
}

async function guardar() {
  errores.value = {}
  error.value = null
  guardando.value = true
  try {
    if (editando.value === 'nuevo') {
      await $fetch('/api/catalogos', { method: 'POST', body: form })
    } else {
      await $fetch(`/api/catalogos/${editando.value}`, { method: 'PATCH', body: form })
    }
    editando.value = null
    await refresh()
  } catch (e) {
    errores.value = camposConError(e)
    if (!Object.keys(errores.value).length) {
      error.value = mensajeError(e, 'No pudimos guardar el catálogo.')
    }
  } finally {
    guardando.value = false
  }
}

async function borrar(c: any) {
  if (!confirm(`¿Borro el catálogo "${c.nombre}"? Los productos no se borran.`)) return
  await $fetch(`/api/catalogos/${c.id}`, { method: 'DELETE' })
  await refresh()
}
</script>

<template>
  <div class="flex flex-col gap-4">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <p class="text-sm text-ink-muted">
        Colecciones de productos para no traer los {{ productos.length }} de golpe y quitar la
        mitad.
      </p>
      <UiBoton @click="editando === 'nuevo' ? (editando = null) : abrirNuevo()">
        {{ editando === 'nuevo' ? 'Cancelar' : 'Catálogo nuevo' }}
      </UiBoton>
    </div>

    <UiTarjeta v-if="editando !== null" :titulo="editando === 'nuevo' ? 'Catálogo nuevo' : 'Editar catálogo'">
      <form class="flex flex-col gap-4" @submit.prevent="guardar">
        <div class="grid gap-4 sm:grid-cols-3">
          <UiCampo v-slot="{ id, invalido }" etiqueta="Nombre" :error="errores.nombre" requerido>
            <UiEntrada :id="id" v-model="form.nombre" :invalido="invalido" placeholder="Asado" />
          </UiCampo>
          <UiCampo v-slot="{ id }" etiqueta="Para qué sirve" class="sm:col-span-2">
            <UiEntrada :id="id" v-model="form.descripcion" placeholder="Carnes a la parrilla, con lo del fuego" />
          </UiCampo>
        </div>

        <div>
          <p class="mb-2 text-xs font-medium text-ink-muted">
            Productos · {{ form.productoIds.length }} elegidos
          </p>
          <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div v-for="[categoria, items] in porCategoria" :key="categoria">
              <button
                type="button"
                class="mb-1 text-2xs tracking-wide text-ink-subtle uppercase hover:text-ink hover:underline"
                @click="alternarCategoria(items)"
              >
                {{ categoria }}
              </button>
              <ul class="flex flex-col gap-0.5">
                <li v-for="p in items" :key="p.id">
                  <label class="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      class="size-3.5 accent-primary"
                      :checked="form.productoIds.includes(p.id)"
                      @change="alternar(p.id)"
                    >
                    {{ p.nombre }}
                  </label>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <p v-if="error" class="aviso rounded-(--radius-sm) border px-3 py-2 text-xs">{{ error }}</p>

        <div class="flex gap-2">
          <UiBoton type="submit" :cargando="guardando" :disabled="!form.nombre">
            Guardar catálogo
          </UiBoton>
          <UiBoton variante="fantasma" @click="editando = null">Cancelar</UiBoton>
        </div>
      </form>
    </UiTarjeta>

    <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      <div
        v-for="c in catalogos ?? []"
        :key="c.id"
        class="flex flex-col gap-2 clay rounded-(--radius-lg) border border-line/60 bg-surface p-4"
      >
        <div class="flex items-start justify-between gap-2">
          <p class="font-medium">{{ c.nombre }}</p>
          <UiInsignia v-if="c.deFabrica">de fábrica</UiInsignia>
        </div>
        <p v-if="c.descripcion" class="text-xs text-ink-muted">{{ c.descripcion }}</p>
        <p class="text-2xs text-ink-subtle">
          {{ c.productos }} {{ c.productos === 1 ? 'producto' : 'productos' }}
        </p>
        <div class="mt-auto flex flex-wrap gap-1 pt-1">
          <template v-if="c.esMio">
            <UiBoton variante="fantasma" tamano="sm" @click="abrirEdicion(c)">Editar</UiBoton>
            <UiBoton variante="peligro" tamano="sm" @click="borrar(c)">Borrar</UiBoton>
          </template>
          <UiBoton v-else variante="fantasma" tamano="sm" @click="abrirNuevo(c)">
            Duplicar y editar
          </UiBoton>
        </div>
      </div>
    </div>
  </div>
</template>
