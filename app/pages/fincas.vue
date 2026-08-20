<script setup lang="ts">
definePageMeta({ layout: 'app', middleware: 'auth' })
useHead({ title: 'Fincas · Gestor de Fincas' })

const { data: lista, refresh } = await useFetch('/api/fincas')

const creando = ref(false)
const guardando = ref(false)
const editando = ref<number | null>(null)
const errores = ref<Record<string, string>>({})

const vacia = () => ({
  nombre: '', ubicacion: '', capacidadPersonas: 10, valor: 0,
  modalidadValor: 'total' as 'total' | 'por_noche', url: '', telefonoContacto: '', notas: ''
})
const form = reactive(vacia())

function abrirEdicion(f: any) {
  editando.value = f.id
  creando.value = false
  Object.assign(form, {
    nombre: f.nombre, ubicacion: f.ubicacion ?? '', capacidadPersonas: f.capacidadPersonas,
    valor: f.valor, modalidadValor: f.modalidadValor, url: f.url ?? '',
    telefonoContacto: f.telefonoContacto ?? '', notas: f.notas ?? ''
  })
}

async function guardar() {
  errores.value = {}
  guardando.value = true
  try {
    if (editando.value) {
      await $fetch(`/api/fincas/${editando.value}`, { method: 'PATCH', body: form })
    } else {
      await $fetch('/api/fincas', { method: 'POST', body: form })
    }
    editando.value = null
    creando.value = false
    Object.assign(form, vacia())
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
  await $fetch(`/api/fincas/${id}`, { method: 'DELETE' })
  await refresh()
}
</script>

<template>
  <div class="flex flex-col gap-6">
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 class="font-display text-2xl">Fincas</h1>
        <p class="mt-1 text-sm text-ink-muted">
          Tus fincas y las que están en paseos donde colaboras. La misma finca sirve para varios
          paseos sin volverla a escribir.
        </p>
      </div>
      <UiBoton @click="creando = !creando; editando = null; Object.assign(form, vacia())">
        {{ creando ? 'Cancelar' : 'Nueva finca' }}
      </UiBoton>
    </div>

    <UiTarjeta v-if="creando || editando" :titulo="editando ? 'Editar finca' : 'Nueva finca'">
      <form class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" @submit.prevent="guardar">
        <UiCampo v-slot="{ id, invalido }" etiqueta="Nombre" :error="errores.nombre" requerido>
          <UiEntrada :id="id" v-model="form.nombre" :invalido="invalido" />
        </UiCampo>
        <UiCampo v-slot="{ id }" etiqueta="Ubicación">
          <UiEntrada :id="id" v-model="form.ubicacion" />
        </UiCampo>
        <UiCampo v-slot="{ id, invalido }" etiqueta="Capacidad" :error="errores.capacidadPersonas" requerido>
          <UiEntrada :id="id" v-model="form.capacidadPersonas" :invalido="invalido" type="number" min="1" />
        </UiCampo>
        <UiCampo v-slot="{ id, invalido }" etiqueta="Valor" :error="errores.valor" requerido>
          <UiEntrada :id="id" v-model="form.valor" :invalido="invalido" type="number" min="0" />
        </UiCampo>
        <UiCampo v-slot="{ id }" etiqueta="Modalidad">
          <UiSelect :id="id" v-model="form.modalidadValor">
            <option v-for="(txt, val) in MODALIDAD_VALOR" :key="val" :value="val">{{ txt }}</option>
          </UiSelect>
        </UiCampo>
        <UiCampo v-slot="{ id }" etiqueta="Teléfono">
          <UiEntrada :id="id" v-model="form.telefonoContacto" />
        </UiCampo>
        <UiCampo v-slot="{ id, invalido }" etiqueta="Enlace" :error="errores.url" class="lg:col-span-2">
          <UiEntrada :id="id" v-model="form.url" :invalido="invalido" placeholder="https://…" />
        </UiCampo>
        <div class="flex items-end gap-2">
          <UiBoton type="submit" :cargando="guardando">Guardar</UiBoton>
          <UiBoton variante="fantasma" @click="creando = false; editando = null">Cancelar</UiBoton>
        </div>
      </form>
    </UiTarjeta>

    <UiTarjeta sin-relleno>
      <UiVacio
        v-if="!lista?.length"
        titulo="Todavía no hay fincas"
        descripcion="Anota las que conozcas con su capacidad y su precio, y las reutilizas en cada paseo. Solo las ves tú y quienes colaboren en tus paseos."
      >
        <UiBoton @click="creando = true">Nueva finca</UiBoton>
      </UiVacio>

      <UiTabla v-else>
        <thead>
          <tr class="border-b border-line bg-sunken text-xs tracking-wide text-ink-muted uppercase">
            <th class="px-4 py-2.5 text-left font-medium">Finca</th>
            <th class="px-4 py-2.5 text-right font-medium">Cupo</th>
            <th class="px-4 py-2.5 text-right font-medium">Valor</th>
            <th class="px-4 py-2.5 text-left font-medium">Contacto</th>
            <th class="px-4 py-2.5"></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="f in lista" :key="f.id" class="border-b border-line transition-colors last:border-0 hover:bg-sunken">
            <td class="px-4 py-2.5">
              <div class="font-medium">
                <a v-if="f.url" :href="f.url" target="_blank" rel="noopener" class="hover:underline">{{ f.nombre }} ↗</a>
                <span v-else>{{ f.nombre }}</span>
              </div>
              <div class="text-2xs text-ink-subtle">
                {{ f.ubicacion }}
                <template v-if="!f.esMia">{{ f.ubicacion ? ' · ' : '' }}la agregó otra persona</template>
              </div>
            </td>
            <td class="tabular px-4 py-2.5 text-right">{{ f.capacidadPersonas }}</td>
            <td class="tabular px-4 py-2.5 text-right">
              {{ pesos(f.valor) }}
              <div class="text-2xs text-ink-subtle">{{ MODALIDAD_VALOR[f.modalidadValor] }}</div>
            </td>
            <td class="px-4 py-2.5 text-ink-muted">{{ f.telefonoContacto || '—' }}</td>
            <td class="px-4 py-2.5">
              <div class="flex justify-end gap-1">
                <template v-if="f.esMia">
                  <UiBoton variante="fantasma" tamano="sm" @click="abrirEdicion(f)">Editar</UiBoton>
                  <UiBoton variante="peligro" tamano="sm" @click="archivar(f.id)">Archivar</UiBoton>
                </template>
                <span v-else class="text-2xs text-ink-subtle">solo lectura</span>
              </div>
            </td>
          </tr>
        </tbody>
      </UiTabla>
    </UiTarjeta>
  </div>
</template>
