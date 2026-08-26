<script setup lang="ts">
/**
 * Los abonos de un huésped: lo que ha ido poniendo, de a poco.
 *
 * El check de "pagó" seguía existiendo pero no servía para esto: la plata entra
 * en partes y sin registro nadie sabe cuánto lleva cada uno. Aquí se anota cada
 * entrada con su fecha, y el saldo sale de restarlo de la cuota.
 */
const { huesped } = defineProps<{
  huesped: { huespedId: number; nombre: string; total: number; abonado: number; saldo: number }
}>()
const emit = defineEmits<{ cambio: []; cerrar: [] }>()

const ruta = useRoute()
const paseoId = computed(() => Number(ruta.params.id))

const { data: lista, refresh } = await useFetch(
  () => `/api/paseos/${paseoId.value}/huespedes/${huesped.huespedId}/abonos`
)

const hoy = new Date().toISOString().slice(0, 10)
const nuevo = reactive({ monto: '', fecha: hoy, metodo: '', notas: '' })
const errores = ref<Record<string, string>>({})
const error = ref<string | null>(null)
const guardando = ref(false)

/** Lo que falta, para poder ofrecerlo de un clic */
const falta = computed(() => Math.max(0, huesped.saldo))

async function registrar() {
  errores.value = {}
  error.value = null
  guardando.value = true
  try {
    await $fetch(`/api/paseos/${paseoId.value}/huespedes/${huesped.huespedId}/abonos`, {
      method: 'POST',
      body: { ...nuevo, monto: Number(nuevo.monto) }
    })
    nuevo.monto = ''
    nuevo.metodo = ''
    nuevo.notas = ''
    await refresh()
    emit('cambio')
  } catch (e) {
    errores.value = camposConError(e)
    if (!Object.keys(errores.value).length) {
      error.value = mensajeError(e, 'No pudimos registrar el abono.')
    }
  } finally {
    guardando.value = false
  }
}

async function borrar(id: number) {
  if (!confirm('¿Borro este abono? La plata deja de contar como recibida.')) return
  await $fetch(`/api/paseos/${paseoId.value}/abonos/${id}`, { method: 'DELETE' })
  await refresh()
  emit('cambio')
}
</script>

<template>
  <div class="flex flex-col gap-4">
    <div class="flex flex-wrap items-baseline gap-x-6 gap-y-1 text-sm">
      <p>
        <span class="text-ink-muted">Le toca</span>
        <span class="cifra ml-1.5">{{ pesos(huesped.total) }}</span>
      </p>
      <p>
        <span class="text-ink-muted">Ha puesto</span>
        <span class="cifra ml-1.5">{{ pesos(huesped.abonado) }}</span>
      </p>
      <p>
        <span class="text-ink-muted">{{ huesped.saldo >= 0 ? 'Le falta' : 'Le sobra' }}</span>
        <span
          class="cifra ml-1.5"
          :class="huesped.saldo > 0 ? 'text-warning-subtle-fg' : huesped.saldo < 0 ? 'text-primary' : 'text-success-subtle-fg'"
        >
          {{ pesos(Math.abs(huesped.saldo)) }}
        </span>
      </p>
    </div>

    <form class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" @submit.prevent="registrar">
      <UiCampo v-slot="{ id, invalido }" etiqueta="Cuánto abonó" :error="errores.monto" requerido>
        <UiEntrada :id="id" v-model="nuevo.monto" :invalido="invalido" type="number" min="1" />
      </UiCampo>
      <UiCampo v-slot="{ id }" etiqueta="Cuándo">
        <UiEntrada :id="id" v-model="nuevo.fecha" type="date" />
      </UiCampo>
      <UiCampo v-slot="{ id }" etiqueta="Cómo" ayuda="Efectivo, Nequi, transferencia…">
        <UiEntrada :id="id" v-model="nuevo.metodo" />
      </UiCampo>
      <div class="flex items-end gap-2">
        <UiBoton type="submit" :cargando="guardando" :disabled="!nuevo.monto">Registrar</UiBoton>
        <!-- Lo más común es que abone justo lo que falta: un clic en vez de
             teclear la cifra y equivocarse en un dígito -->
        <UiBoton
          v-if="falta > 0"
          variante="fantasma"
          @click="nuevo.monto = String(falta)"
        >
          Lo que falta
        </UiBoton>
      </div>
    </form>

    <p v-if="error" class="aviso rounded-(--radius-sm) border px-3 py-2 text-xs">{{ error }}</p>

    <div v-if="lista?.length" class="rounded-(--radius-sm) border border-line">
      <ul class="divide-y divide-(--line)">
        <li
          v-for="a in lista"
          :key="a.id"
          class="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 text-xs"
        >
          <span class="cifra min-w-24">{{ pesos(a.monto) }}</span>
          <span class="text-ink-muted">{{ fechaCorta(a.fecha) }}</span>
          <span v-if="a.metodo" class="text-ink-muted">· {{ a.metodo }}</span>
          <span v-if="a.notas" class="text-ink-subtle">· {{ a.notas }}</span>
          <span class="flex-1 text-right text-2xs text-ink-subtle">
            lo anotó {{ a.registradoPor ?? 'alguien' }}
          </span>
          <UiBoton variante="fantasma" tamano="sm" @click="borrar(a.id)">Borrar</UiBoton>
        </li>
      </ul>
    </div>
    <p v-else class="text-xs text-ink-subtle">Todavía no ha abonado nada.</p>

    <div>
      <UiBoton variante="fantasma" tamano="sm" @click="emit('cerrar')">Cerrar</UiBoton>
    </div>
  </div>
</template>
