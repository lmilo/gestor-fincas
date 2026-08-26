<script setup lang="ts">
definePageMeta({ layout: 'app', middleware: 'auth' })

const ruta = useRoute()
const { data: paseo, paseoId } = usePaseoActual()

useHead(() => ({ title: `${paseo.value?.nombre ?? 'Paseo'} · Gestor de Fincas` }))

const PESTANAS = [
  { seg: '', texto: 'Resumen' },
  { seg: 'fincas', texto: 'Fincas' },
  { seg: 'huespedes', texto: 'Huéspedes' },
  { seg: 'mercado', texto: 'Mercado' },
  { seg: 'licor', texto: 'Licor' },
  { seg: 'transporte', texto: 'Transporte' },
  { seg: 'liquidacion', texto: 'Liquidación' },
  { seg: 'equipo', texto: 'Equipo' }
]

const base = computed(() => `/paseos/${paseoId.value}`)

function activa(seg: string) {
  const destino = seg ? `${base.value}/${seg}` : base.value
  return ruta.path === destino
}

/** Cupo de la finca elegida: sin finca no hay techo que mostrar */
const cupo = computed(() => paseo.value?.fincaElegida?.capacidadPersonas ?? null)
const sobrecupo = computed(
  () => cupo.value !== null && (paseo.value?.conteo.confirmados ?? 0) > cupo.value
)
</script>

<template>
  <div v-if="paseo" class="flex flex-col gap-6">
    <header class="clay rounded-(--radius-lg) border border-line/60 bg-surface">
      <div class="flex flex-wrap items-start justify-between gap-4 px-5 pt-5">
        <div>
          <div class="flex items-center gap-3">
            <h1 class="font-display text-2xl">{{ paseo.nombre }}</h1>
            <UiInsignia :tono="TONO_PASEO[paseo.estado]">{{ ESTADO_PASEO[paseo.estado] }}</UiInsignia>
          </div>

          <p class="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ink-muted">
            <span>{{ rangoFechas(paseo.fechaInicio, paseo.fechaFin) }}</span>
            <span aria-hidden="true">·</span>
            <span>{{ paseo.noches }} {{ paseo.noches === 1 ? 'noche' : 'noches' }}</span>
            <span aria-hidden="true">·</span>
            <NuxtLink v-if="paseo.fincaElegida" :to="`${base}/fincas`" class="text-ink hover:underline">
              {{ paseo.fincaElegida.nombre }}
            </NuxtLink>
            <NuxtLink v-else :to="`${base}/fincas`" class="text-warning-subtle-fg hover:underline">
              Sin finca elegida
            </NuxtLink>
          </p>
        </div>

        <NuxtLink
          :to="`${base}/huespedes`"
          class="rounded-(--radius) border border-line px-4 py-2 text-right transicion-suave hover:bg-sunken"
        >
          <p class="text-2xs tracking-wide text-ink-muted uppercase">Confirmados</p>
          <p class="cifra text-xl" :class="sobrecupo ? 'text-danger' : ''">
            {{ paseo.conteo.confirmados }}<span v-if="cupo" class="text-ink-subtle">/{{ cupo }}</span>
          </p>
          <p v-if="paseo.conteo.pendientes" class="text-2xs text-warning-subtle-fg">
            {{ paseo.conteo.pendientes }} por confirmar
          </p>
        </NuxtLink>
      </div>

      <p
        v-if="sobrecupo"
        class="mx-5 mt-4 rounded-(--radius-sm) bg-danger-subtle px-3 py-2 text-xs text-danger-subtle-fg"
      >
        Hay más gente confirmada que cupos en {{ paseo.fincaElegida?.nombre }}.
      </p>

      <nav class="scroll-limpio mt-4 flex gap-1 overflow-x-auto border-t border-line px-3 pt-2 pb-0">
        <NuxtLink
          v-for="t in PESTANAS"
          :key="t.seg"
          :to="t.seg ? `${base}/${t.seg}` : base"
          class="-mb-px border-b-2 px-3 py-2 text-sm whitespace-nowrap transicion-suave"
          :class="
            activa(t.seg)
              ? 'border-primary font-medium text-ink'
              : 'border-transparent text-ink-muted hover:text-ink'
          "
        >
          {{ t.texto }}
        </NuxtLink>
      </nav>
    </header>

    <NuxtPage />
  </div>
</template>
