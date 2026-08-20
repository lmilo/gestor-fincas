<script setup lang="ts">
/**
 * Ficha completa de un huésped, editable.
 *
 * Antes esto era una fila desplegable de solo lectura que se abría haciendo
 * clic en el nombre, sin ninguna señal de que se pudiera abrir. Y leer no
 * alcanza: la gente se anota por el link con el teléfono mal escrito, o sin
 * documento que la finca después pide. Quien organiza tiene que poder
 * corregirlo sin ir a la base de datos.
 */
const { huesped } = defineProps<{ huesped: any }>()
const emit = defineEmits<{ guardado: []; cerrar: [] }>()

const ruta = useRoute()
const paseoId = computed(() => Number(ruta.params.id))

const form = reactive({
  nombreCompleto: huesped.nombreCompleto,
  telefono: huesped.telefono,
  documento: huesped.documento ?? '',
  contactoEmergenciaNombre: huesped.contactoEmergenciaNombre ?? '',
  contactoEmergenciaTelefono: huesped.contactoEmergenciaTelefono ?? '',
  tomaLicor: huesped.tomaLicor,
  restriccion: huesped.restriccion,
  restriccionDetalle: huesped.restriccionDetalle ?? '',
  llegaPorSuCuenta: huesped.llegaPorSuCuenta,
  notas: huesped.notas ?? ''
})

const etiquetaEstado = computed(
  () => ESTADO_HUESPED[huesped.estado as keyof typeof ESTADO_HUESPED] ?? huesped.estado
)

const editar = ref(false)
const errores = ref<Record<string, string>>({})
const error = ref<string | null>(null)
const guardando = ref(false)
const guardado = ref(false)

/** Solo se manda lo que de verdad cambió: un PATCH con todo pisaría de más */
const cambios = computed(() => {
  const salida: Record<string, unknown> = {}
  for (const [clave, valor] of Object.entries(form)) {
    const original = huesped[clave] ?? (typeof valor === 'boolean' ? false : '')
    if (valor !== original) salida[clave] = valor === '' ? null : valor
  }
  return salida
})

const hayCambios = computed(() => Object.keys(cambios.value).length > 0)

async function guardar() {
  if (!hayCambios.value) return
  errores.value = {}
  error.value = null
  guardando.value = true
  try {
    await $fetch(`/api/paseos/${paseoId.value}/huespedes/${huesped.id}`, {
      method: 'PATCH',
      body: cambios.value
    })
    guardado.value = true
    editar.value = false
    setTimeout(() => (guardado.value = false), 2500)
    emit('guardado')
  } catch (e) {
    errores.value = camposConError(e)
    if (!Object.keys(errores.value).length) {
      error.value = mensajeError(e, 'No pudimos guardar los cambios.')
    }
  } finally {
    guardando.value = false
  }
}
</script>

<template>
  <div class="flex flex-col gap-4">
    <!-- Primero los datos, en limpio. Editar es la excepción, consultarlos es
         lo que se hace todos los días: cuando alguien pregunta "¿a qué era
         alérgica Ana?" nadie quiere un formulario. -->
    <dl v-if="!editar" class="grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
      <div>
        <dt class="text-xs text-ink-muted">Teléfono</dt>
        <dd class="mt-0.5">
          <a :href="`tel:${huesped.telefono}`" class="hover:underline">{{ huesped.telefono }}</a>
          <a
            :href="`https://wa.me/57${String(huesped.telefono).replace(/\D/g, '').slice(-10)}`"
            target="_blank"
            rel="noopener"
            class="ml-2 text-xs text-primary hover:underline"
          >
            WhatsApp ↗
          </a>
        </dd>
      </div>

      <div>
        <dt class="text-xs text-ink-muted">Documento</dt>
        <dd class="mt-0.5" :class="huesped.documento ? '' : 'text-ink-subtle'">
          {{ huesped.documento || 'sin documento' }}
        </dd>
      </div>

      <div>
        <dt class="text-xs text-ink-muted">Alimentación</dt>
        <dd class="mt-0.5">
          <span :class="huesped.restriccion === 'alergia' ? 'text-warning-subtle-fg' : ''">
            {{ RESTRICCION[huesped.restriccion as keyof typeof RESTRICCION] }}
          </span>
          <template v-if="huesped.restriccion === 'alergia'">
            <strong v-if="huesped.restriccionDetalle" class="text-warning-subtle-fg">
              · {{ huesped.restriccionDetalle }}
            </strong>
            <span v-else class="text-2xs text-warning-subtle-fg"> · no dijo a qué</span>
          </template>
        </dd>
      </div>

      <!-- El contacto de emergencia existe para una emergencia: tiene que
           poder marcarse de un toque, no leerse y transcribirse. -->
      <div class="sm:col-span-2">
        <dt class="text-xs text-ink-muted">Contacto de emergencia</dt>
        <dd class="mt-0.5" :class="huesped.contactoEmergenciaNombre ? '' : 'text-ink-subtle'">
          <template v-if="huesped.contactoEmergenciaNombre || huesped.contactoEmergenciaTelefono">
            {{ huesped.contactoEmergenciaNombre || 'sin nombre' }}
            <a
              v-if="huesped.contactoEmergenciaTelefono"
              :href="`tel:${huesped.contactoEmergenciaTelefono}`"
              class="ml-1 text-primary hover:underline"
            >
              {{ huesped.contactoEmergenciaTelefono }}
            </a>
          </template>
          <template v-else>no dejó contacto de emergencia</template>
        </dd>
      </div>

      <div>
        <dt class="text-xs text-ink-muted">Licor y transporte</dt>
        <dd class="mt-0.5 flex flex-wrap gap-1">
          <UiInsignia v-if="!huesped.tomaLicor">No toma</UiInsignia>
          <UiInsignia v-if="huesped.llegaPorSuCuenta">Llega por su cuenta</UiInsignia>
          <span v-if="huesped.tomaLicor && !huesped.llegaPorSuCuenta" class="text-ink-subtle">
            toma licor · comparte transporte
          </span>
        </dd>
      </div>

      <div v-if="huesped.notas" class="sm:col-span-2 lg:col-span-3">
        <dt class="text-xs text-ink-muted">Notas del equipo</dt>
        <dd class="mt-0.5">{{ huesped.notas }}</dd>
      </div>
    </dl>

    <div v-if="!editar" class="flex gap-2">
      <UiBoton variante="secundario" tamano="sm" @click="editar = true">Corregir datos</UiBoton>
      <UiBoton variante="fantasma" tamano="sm" @click="emit('cerrar')">Cerrar</UiBoton>
    </div>

    <form v-else class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" @submit.prevent="guardar">
      <UiCampo v-slot="{ id, invalido }" etiqueta="Nombre completo" :error="errores.nombreCompleto" requerido>
        <UiEntrada :id="id" v-model="form.nombreCompleto" :invalido="invalido" />
      </UiCampo>

      <UiCampo v-slot="{ id, invalido }" etiqueta="Teléfono" :error="errores.telefono" requerido>
        <UiEntrada :id="id" v-model="form.telefono" :invalido="invalido" type="tel" />
      </UiCampo>

      <UiCampo v-slot="{ id }" etiqueta="Documento" ayuda="Algunas fincas lo piden al reservar">
        <UiEntrada :id="id" v-model="form.documento" />
      </UiCampo>

      <UiCampo v-slot="{ id }" etiqueta="Contacto de emergencia">
        <UiEntrada :id="id" v-model="form.contactoEmergenciaNombre" />
      </UiCampo>

      <UiCampo v-slot="{ id }" etiqueta="Su teléfono">
        <UiEntrada :id="id" v-model="form.contactoEmergenciaTelefono" type="tel" />
      </UiCampo>

      <UiCampo v-slot="{ id }" etiqueta="Alimentación" ayuda="Cambia cuánto mercado se compra">
        <UiSelect :id="id" v-model="form.restriccion">
          <option v-for="(txt, val) in RESTRICCION" :key="val" :value="val">{{ txt }}</option>
        </UiSelect>
      </UiCampo>

      <UiCampo
        v-if="form.restriccion === 'alergia'"
        v-slot="{ id }"
        etiqueta="¿A qué es alérgico?"
        class="sm:col-span-2"
      >
        <UiEntrada :id="id" v-model="form.restriccionDetalle" />
      </UiCampo>

      <UiCampo v-slot="{ id }" etiqueta="Notas" ayuda="Solo las ve el equipo" class="sm:col-span-2">
        <UiEntrada :id="id" v-model="form.notas" />
      </UiCampo>

      <div class="flex flex-col justify-end gap-2 text-sm">
        <label class="flex items-center gap-2">
          <input v-model="form.tomaLicor" type="checkbox" class="size-4 accent-primary">
          Toma licor
        </label>
        <label class="flex items-center gap-2">
          <input v-model="form.llegaPorSuCuenta" type="checkbox" class="size-4 accent-primary">
          Llega por su cuenta
        </label>
      </div>

      <div class="flex items-end gap-2 sm:col-span-2 lg:col-span-3">
        <UiBoton type="submit" :cargando="guardando" :disabled="!hayCambios">
          {{ guardado ? 'Guardado' : 'Guardar cambios' }}
        </UiBoton>
        <UiBoton variante="fantasma" @click="editar = false">Cancelar</UiBoton>
        <span v-if="hayCambios && !guardando" class="pb-2 text-2xs text-warning-subtle-fg">
          sin guardar
        </span>
      </div>
    </form>

    <p v-if="error" class="aviso rounded-[--radius-sm] border px-3 py-2 text-xs">{{ error }}</p>

    <!-- Lo que no se edita: de dónde salió este registro y cuándo -->
    <dl class="flex flex-wrap gap-x-8 gap-y-1 border-t border-line pt-3 text-2xs text-ink-subtle">
      <div>
        <dt class="inline">Se anotó</dt>
        <dd class="inline text-ink-muted">
          {{ haceCuanto(huesped.createdAt) }} ·
          {{ huesped.origenRegistro === 'publico' ? 'por el link' : 'a mano' }}
        </dd>
      </div>
      <div v-if="huesped.pagoMarcadoEn">
        <dt class="inline">Pagó</dt>
        <dd class="inline text-ink-muted">{{ fechaCorta(String(huesped.pagoMarcadoEn)) }}</dd>
      </div>
      <div>
        <dt class="inline">Estado</dt>
        <dd class="inline text-ink-muted">{{ etiquetaEstado }}</dd>
      </div>
    </dl>
  </div>
</template>
