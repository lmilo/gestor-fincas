<script setup lang="ts">
/**
 * Cómo va el gasto contra lo presupuestado.
 *
 * Lo que importa estando en el supermercado no es el total de la lista, es
 * cuánto se lleva puesto del presupuesto ahora mismo. Por eso lo gastado sale
 * de lo marcado como comprado y no de la lista completa: el aviso llega cuando
 * la plata de verdad salió.
 *
 * Y "se va a pasar" se dice aparte de "se pasó", porque piden reacciones
 * distintas: uno llega a tiempo de quitar algo del carrito, el otro ya es un
 * hecho.
 */
/**
 * Sirve para mercado, licor, transporte y finca: lo que cambia entre ellos es el
 * vocabulario, no la aritmetica. Las etiquetas entran por props en vez de estar
 * escritas adentro, porque "toda la lista costaria" no significa nada hablando
 * de una finca.
 */
const {
  presupuesto,
  nombre,
  etiquetaGastado = 'Llevas comprado',
  etiquetaProyectado = 'Toda la lista costaría',
  nota,
  avisoExcedido,
  avisoSeVaAPasar,
  ayudaSinPresupuesto
} = defineProps<{
  presupuesto: {
    presupuesto: number
    gastado: number
    proyectado: number
    disponible: number
    estado: 'sin_presupuesto' | 'holgado' | 'ajustado' | 'se_va_a_pasar' | 'excedido'
  }
  /** Como se lee en «Presupuesto de ___»: mercado, licor, transporte, la finca */
  nombre: string
  etiquetaGastado?: string
  etiquetaProyectado?: string
  /** Contexto al lado de lo gastado: «3 de 56 productos» */
  nota?: string
  avisoExcedido?: string
  avisoSeVaAPasar?: string
  ayudaSinPresupuesto?: string
}>()
const emit = defineEmits<{ guardar: [number] }>()

const editando = ref(false)
const valor = ref(String(presupuesto.presupuesto || ''))
const guardando = ref(false)
const campo = useTemplateRef<{ $el: HTMLInputElement }>('campo')

watch(editando, async (abierto) => {
  if (!abierto) return
  await nextTick()
  campo.value?.$el?.focus()
  campo.value?.$el?.select()
})

watch(
  () => presupuesto.presupuesto,
  (v) => {
    if (!editando.value) valor.value = String(v || '')
  }
)

async function guardar() {
  guardando.value = true
  try {
    emit('guardar', Number(valor.value) || 0)
    editando.value = false
  } finally {
    guardando.value = false
  }
}

/** Cuánto del presupuesto se lleva gastado, topado al 100 % para la barra */
const porcentaje = computed(() => {
  if (presupuesto.presupuesto <= 0) return 0
  return Math.min(100, Math.round((presupuesto.gastado / presupuesto.presupuesto) * 100))
})

/** La proyección puede pasarse del 100 %: ahí está el aviso */
const porcentajeProyectado = computed(() => {
  if (presupuesto.presupuesto <= 0) return 0
  return Math.min(100, Math.round((presupuesto.proyectado / presupuesto.presupuesto) * 100))
})

const TONO = {
  sin_presupuesto: { barra: 'bg-line-strong', texto: 'text-ink-muted' },
  holgado: { barra: 'bg-success', texto: 'text-success-subtle-fg' },
  ajustado: { barra: 'bg-warning', texto: 'text-warning-subtle-fg' },
  se_va_a_pasar: { barra: 'bg-warning', texto: 'text-warning-subtle-fg' },
  excedido: { barra: 'bg-danger', texto: 'text-danger-subtle-fg' }
} as const

const tono = computed(() => TONO[presupuesto.estado])
</script>

<template>
  <UiTarjeta>
    <div class="flex flex-col gap-3">
      <div class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
        <div>
          <p class="text-xs text-ink-muted">Presupuesto de {{ nombre }}</p>

          <!-- Con foco de una: se hace clic en «Poner un presupuesto» para
               escribir un numero, y pedir un segundo clic en el campo es
               obligar a la persona a repetir lo que ya dijo. -->
          <form v-if="editando" class="mt-1 flex items-center gap-2" @submit.prevent="guardar">
            <UiEntrada
              ref="campo"
              v-model="valor"
              type="number"
              min="0"
              class="!h-9 w-36"
              @keyup.escape="editando = false"
            />
            <UiBoton type="submit" tamano="sm" :cargando="guardando">Guardar</UiBoton>
            <UiBoton variante="fantasma" tamano="sm" @click="editando = false">Cancelar</UiBoton>
          </form>

          <button
            v-else
            type="button"
            class="cifra mt-0.5 block text-xl hover:underline"
            @click="editando = true"
          >
            <template v-if="presupuesto.presupuesto > 0">{{ pesos(presupuesto.presupuesto) }}</template>
            <span v-else class="text-base font-normal text-primary">Poner un presupuesto</span>
          </button>
        </div>

        <div v-if="presupuesto.presupuesto > 0" class="text-right">
          <p class="text-xs text-ink-muted">
            {{ presupuesto.disponible >= 0 ? 'Queda' : 'Te pasaste por' }}
          </p>
          <p class="cifra mt-0.5 text-xl" :class="tono.texto">
            {{ pesos(Math.abs(presupuesto.disponible)) }}
          </p>
        </div>
      </div>

      <template v-if="presupuesto.presupuesto > 0">
        <!-- Dos marcas en la misma barra: lo gastado, y hasta dónde llegaría la
             lista completa. La segunda es la que avisa a tiempo. -->
        <!-- El canal se hunde y la barra sobresale: un progreso es
             literalmente algo que llena un surco. -->
        <div class="clay-hundido relative h-2.5 overflow-hidden rounded-full bg-sunken">
          <div
            class="absolute inset-y-0 left-0 rounded-full bg-line-strong/40"
            :style="{ width: `${porcentajeProyectado}%` }"
          />
          <div
            class="absolute inset-y-0 left-0 rounded-full transition-[width]"
            :class="tono.barra"
            :style="{ width: `${porcentaje}%`, transitionDuration: 'var(--dur)' }"
          />
        </div>

        <div class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-xs">
          <p>
            <span class="text-ink-muted">{{ etiquetaGastado }}</span>
            <span class="cifra ml-1.5">{{ pesos(presupuesto.gastado) }}</span>
            <span v-if="nota" class="ml-1 text-ink-subtle">· {{ nota }}</span>
          </p>
          <!-- Sin proyeccion cuando lo gastado ya es todo: repetir el mismo
               numero con otro nombre no informa, confunde. -->
          <p v-if="etiquetaProyectado">
            <span class="text-ink-muted">{{ etiquetaProyectado }}</span>
            <span class="cifra ml-1.5">{{ pesos(presupuesto.proyectado) }}</span>
          </p>
        </div>

        <p
          v-if="presupuesto.estado === 'excedido'"
          class="aviso rounded-(--radius-sm) border px-3 py-2 text-xs"
        >
          <strong>Ya te pasaste del presupuesto</strong> de {{ nombre }} por
          {{ pesos(-presupuesto.disponible) }}.
          <template v-if="avisoExcedido">{{ avisoExcedido }}</template>
          <template v-else>
            Lo que falta por comprar suma
            {{ pesos(presupuesto.proyectado - presupuesto.gastado) }} más.
          </template>
        </p>

        <p
          v-else-if="presupuesto.estado === 'se_va_a_pasar'"
          class="aviso rounded-(--radius-sm) border px-3 py-2 text-xs"
        >
          <template v-if="avisoSeVaAPasar">
            {{ avisoSeVaAPasar }}
            <strong>{{ pesos(presupuesto.proyectado - presupuesto.presupuesto) }}</strong> de más.
          </template>
          <template v-else>
            Vas bien, pero <strong>si compras toda la lista te pasas</strong> por
            {{ pesos(presupuesto.proyectado - presupuesto.presupuesto) }}. Todavía hay tiempo de
            quitar algo o bajar cantidades.
          </template>
        </p>
      </template>

      <p v-else class="text-xs text-ink-subtle">
        {{ ayudaSinPresupuesto ?? 'Sin presupuesto no avisamos nada. Ponle uno y te decimos cuánto llevas gastado a medida que marcas lo comprado.' }}
      </p>
    </div>
  </UiTarjeta>
</template>
