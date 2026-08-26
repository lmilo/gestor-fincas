<script setup lang="ts">
/** Casi todo el mundo abre esto desde un link de WhatsApp en el teléfono:
    se diseña primero para móvil. Ver _branding/LAYOUT.md */
definePageMeta({ layout: false })

const ruta = useRoute()
const token = computed(() => String(ruta.params.token))

const { data: paseo, error } = await useFetch(() => `/api/publico/${token.value}`)

useHead(() => ({ title: paseo.value ? `${paseo.value.nombre} · Anótate` : 'Paseo' }))

const guardando = ref(false)
const errores = ref<Record<string, string>>({})
const errorGeneral = ref<string | null>(null)

const form = reactive({
  nombreCompleto: '',
  telefono: '',
  documento: '',
  contactoEmergenciaNombre: '',
  contactoEmergenciaTelefono: '',
  tomaLicor: true,
  restriccion: 'ninguna' as keyof typeof RESTRICCION,
  restriccionDetalle: '',
  llegaPorSuCuenta: false
})

async function enviar() {
  errores.value = {}
  errorGeneral.value = null
  guardando.value = true
  try {
    await $fetch(`/api/publico/${token.value}/registro`, { method: 'POST', body: form })
    await navigateTo(`/p/${token.value}/listo`)
  } catch (e: any) {
    const campos = camposConError(e)
    errores.value = campos
    if (!Object.keys(campos).length) errorGeneral.value = mensajeError(e, 'No pudimos anotarte. Intenta de nuevo.')
  } finally {
    guardando.value = false
  }
}
</script>

<template>
  <div class="relative min-h-dvh bg-paper text-ink">
    <div class="mx-auto max-w-lg px-5 py-10">
      <div v-if="error" class="clay rounded-(--radius-lg) border border-line/60 bg-surface p-6 text-center">
        <p class="font-display text-lg">Este link no existe</p>
        <p class="mt-2 text-sm text-ink-muted">Pídele a quien organiza que te lo mande otra vez.</p>
      </div>

      <template v-else-if="paseo">
        <header>
          <p class="text-xs tracking-widest text-ink-subtle uppercase">Te invitaron a</p>
          <h1 class="mt-1 font-display text-3xl">{{ paseo.nombre }}</h1>
          <dl class="mt-4 flex flex-col gap-1.5 text-sm">
            <div class="flex gap-2">
              <dt class="w-20 shrink-0 text-ink-subtle">Cuándo</dt>
              <dd>{{ rangoFechas(paseo.fechaInicio, paseo.fechaFin) }} · {{ paseo.noches }} {{ paseo.noches === 1 ? 'noche' : 'noches' }}</dd>
            </div>
            <div class="flex gap-2">
              <dt class="w-20 shrink-0 text-ink-subtle">Dónde</dt>
              <dd v-if="paseo.finca">
                {{ paseo.finca.nombre }}<template v-if="paseo.finca.ubicacion">, {{ paseo.finca.ubicacion }}</template>
                <a v-if="paseo.finca.url" :href="paseo.finca.url" target="_blank" rel="noopener" class="ml-1 underline">ver ↗</a>
              </dd>
              <dd v-else class="text-warning-subtle-fg">Todavía se está definiendo</dd>
            </div>
            <div class="flex gap-2">
              <dt class="w-20 shrink-0 text-ink-subtle">Van</dt>
              <dd>
                {{ paseo.confirmados }} confirmados<template v-if="paseo.finca"> de {{ paseo.finca.capacidadPersonas }} cupos</template>
              </dd>
            </div>
          </dl>
        </header>

        <div v-if="!paseo.admiteRegistro" class="mt-8 clay rounded-(--radius-lg) border border-line/60 bg-surface p-5 text-center">
          <p class="font-medium">Este paseo ya no está recibiendo gente</p>
          <p class="mt-1 text-sm text-ink-muted">Habla con quien organiza.</p>
        </div>

        <form v-else class="mt-8 flex flex-col gap-5" @submit.prevent="enviar">
          <h2 class="font-display text-xl">Anótate</h2>

          <UiCampo v-slot="{ id, invalido }" etiqueta="Nombre completo" :error="errores.nombreCompleto" requerido>
            <UiEntrada :id="id" v-model="form.nombreCompleto" :invalido="invalido" class="!h-11" />
          </UiCampo>

          <UiCampo v-slot="{ id, invalido }" etiqueta="Teléfono / WhatsApp" :error="errores.telefono" requerido>
            <UiEntrada :id="id" v-model="form.telefono" :invalido="invalido" type="tel" inputmode="tel" class="!h-11" />
          </UiCampo>

          <UiCampo v-slot="{ id }" etiqueta="Documento" ayuda="Algunas fincas lo piden al reservar">
            <UiEntrada :id="id" v-model="form.documento" inputmode="numeric" class="!h-11" />
          </UiCampo>

          <div class="grid gap-5 sm:grid-cols-2">
            <UiCampo v-slot="{ id }" etiqueta="Contacto de emergencia">
              <UiEntrada :id="id" v-model="form.contactoEmergenciaNombre" class="!h-11" />
            </UiCampo>
            <UiCampo v-slot="{ id }" etiqueta="Su teléfono">
              <UiEntrada :id="id" v-model="form.contactoEmergenciaTelefono" type="tel" inputmode="tel" class="!h-11" />
            </UiCampo>
          </div>

          <UiCampo v-slot="{ id }" etiqueta="Alimentación" ayuda="Esto cambia cuánto mercado se compra">
            <UiSelect :id="id" v-model="form.restriccion" class="!h-11">
              <option v-for="(txt, val) in RESTRICCION" :key="val" :value="val">{{ txt }}</option>
            </UiSelect>
          </UiCampo>

          <UiCampo v-if="form.restriccion === 'alergia'" v-slot="{ id }" etiqueta="¿A qué eres alérgico?">
            <UiEntrada :id="id" v-model="form.restriccionDetalle" class="!h-11" />
          </UiCampo>

          <div class="flex flex-col gap-3 clay rounded-(--radius-lg) border border-line/60 bg-surface p-4">
            <label class="flex min-h-11 items-center gap-3 text-sm">
              <input v-model="form.tomaLicor" type="checkbox" class="size-5 accent-primary">
              Tomo licor
            </label>
            <label class="flex min-h-11 items-center gap-3 text-sm">
              <input v-model="form.llegaPorSuCuenta" type="checkbox" class="size-5 accent-primary">
              Llego por mi cuenta (no comparto transporte)
            </label>
          </div>

          <p v-if="errorGeneral" class="rounded-(--radius-sm) bg-danger-subtle px-3 py-2 text-sm text-danger-subtle-fg">
            {{ errorGeneral }}
          </p>

          <UiBoton type="submit" :cargando="guardando" class="!h-12 w-full">Anotarme</UiBoton>

          <p class="text-center text-xs text-ink-subtle">
            Quedas pendiente hasta que quien organiza te confirme.
          </p>
        </form>
      </template>
    </div>
  </div>
</template>
