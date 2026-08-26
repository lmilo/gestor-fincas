<script setup lang="ts">
definePageMeta({ layout: false })

const ruta = useRoute()
const token = computed(() => String(ruta.params.token))
const { loggedIn, user } = useUserSession()

const { data: inv, error: errorCarga } = await useFetch(() => `/api/invitaciones/${token.value}`)

useHead(() => ({ title: inv.value ? `Invitación a ${inv.value.paseo}` : 'Invitación' }))

const aceptando = ref(false)
const error = ref<string | null>(null)

/** Se vuelve aquí después de entrar o de registrarse: la invitación no se pierde */
const rutaVuelta = computed(() => `/invitacion/${token.value}`)

async function aceptar() {
  error.value = null
  aceptando.value = true
  try {
    const r = await $fetch<{ paseoId: number }>(`/api/invitaciones/${token.value}/aceptar`, {
      method: 'POST'
    })
    await navigateTo(`/paseos/${r.paseoId}`)
  } catch (e) {
    error.value = mensajeError(e, 'No pudimos aceptar la invitación.')
  } finally {
    aceptando.value = false
  }
}

const MOTIVO: Record<string, string> = {
  usada: 'Esta invitación ya se usó.',
  revocada: 'Quien te invitó canceló esta invitación.',
  caducada: 'Esta invitación se venció.',
  paseo_borrado: 'El paseo al que te invitaron ya no existe.'
}
</script>

<template>
  <div class="relative grid min-h-dvh place-items-center bg-paper px-5 py-12 text-ink">
    <div class="w-full max-w-md">
      <div v-if="errorCarga" class="text-center">
        <h1 class="font-display text-3xl">Esta invitación no existe</h1>
        <p class="mt-3 text-sm text-ink-muted">
          Pídele a quien te invitó que te mande el enlace otra vez.
        </p>
      </div>

      <template v-else-if="inv">
        <p class="text-xs tracking-widest text-ink-subtle uppercase">Te invitaron a organizar</p>
        <h1 class="mt-1 font-display text-3xl">{{ inv.paseo }}</h1>
        <p class="mt-3 text-sm text-ink-muted">
          <strong class="text-ink">{{ inv.invitadoPor }}</strong> te invitó a colaborar.
          {{ inv.fechas }}.
        </p>

        <div v-if="inv.estado !== 'vigente'" class="mt-8 clay rounded-(--radius-lg) border border-line/60 bg-surface p-5">
          <p class="font-medium">{{ MOTIVO[inv.estado] ?? 'Esta invitación ya no sirve.' }}</p>
          <NuxtLink to="/paseos" class="mt-3 inline-block text-sm text-primary hover:underline">
            Ir a mis paseos
          </NuxtLink>
        </div>

        <template v-else>
          <div class="mt-8 clay rounded-(--radius-lg) border border-line/60 bg-surface p-5">
            <p class="text-sm text-ink-muted">
              Vas a poder anotar fincas, confirmar gente, armar el mercado y llevar las cuentas de
              este paseo. No vas a ver los otros paseos de {{ inv.invitadoPor }}.
            </p>
          </div>

          <!-- Aceptar con una cuenta distinta a la invitada funciona, pero
               conviene avisarlo antes de que pase -->
          <p
            v-if="loggedIn && inv.sesion && !inv.sesion.coincide"
            class="aviso mt-4 rounded-(--radius-sm) border px-3 py-2 text-xs"
          >
            La invitación es para <strong>{{ inv.emailDestino }}</strong> y estás dentro como
            <strong>{{ inv.sesion.email }}</strong>. Si aceptas, el acceso queda en esta cuenta.
          </p>

          <p v-if="error" class="aviso mt-4 rounded-(--radius-sm) border px-3 py-2 text-xs">
            {{ error }}
          </p>

          <div v-if="loggedIn" class="mt-6">
            <UiBoton :cargando="aceptando" class="!h-11 w-full" @click="aceptar">
              Aceptar la invitación
            </UiBoton>
          </div>

          <div v-else class="mt-6 flex flex-col gap-3">
            <p class="text-sm text-ink-muted">
              Para aceptar necesitas una cuenta. Es gratis y toma un minuto.
            </p>
            <UiBoton
              class="!h-11 w-full"
              @click="navigateTo(`/registro?destino=${encodeURIComponent(rutaVuelta)}`)"
            >
              Crear cuenta
            </UiBoton>
            <UiBoton
              variante="secundario"
              class="!h-11 w-full"
              @click="navigateTo(`/entrar?destino=${encodeURIComponent(rutaVuelta)}`)"
            >
              Ya tengo cuenta
            </UiBoton>
          </div>
        </template>
      </template>
    </div>
  </div>
</template>
