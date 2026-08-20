<script setup lang="ts">
definePageMeta({ layout: false })
useHead({ title: 'Entrar · Gestor de Fincas' })

const ruta = useRoute()
const { fetch: refrescarSesion, loggedIn } = useUserSession()

const email = ref('')
const password = ref('')
const error = ref<string | null>(null)
const cargando = ref(false)

/** Cuando falta confirmar el correo se ofrece el reenvío en lugar de un error a secas */
const faltaVerificar = ref(false)
const reenviando = ref(false)
const reenviado = ref(false)

if (loggedIn.value) await navigateTo('/paseos')

const destino = computed(() => (ruta.query.destino as string) || '/paseos')

async function entrar() {
  error.value = null
  faltaVerificar.value = false
  reenviado.value = false
  cargando.value = true
  try {
    await $fetch('/api/auth/login', {
      method: 'POST',
      body: { email: email.value, password: password.value }
    })
    await refrescarSesion()
    await navigateTo(destino.value)
  } catch (e: any) {
    faltaVerificar.value = Boolean(e?.data?.data?.faltaVerificar)
    error.value = mensajeError(e, 'No pudimos entrar. Intenta de nuevo.')
  } finally {
    cargando.value = false
  }
}

async function reenviar() {
  reenviando.value = true
  try {
    await $fetch('/api/auth/reenviar-verificacion', { method: 'POST', body: { email: email.value } })
    reenviado.value = true
  } finally {
    reenviando.value = false
  }
}
</script>

<template>
  <div class="relative grid min-h-dvh place-items-center bg-paper px-5 py-12 text-ink">
    <div class="w-full max-w-sm">
      <h1 class="font-display text-3xl">Gestor de Fincas</h1>
      <p class="mt-2 text-sm text-ink-muted">Paseos, mercado y cuentas claras.</p>

      <form class="mt-8 flex flex-col gap-4" @submit.prevent="entrar">
        <UiCampo v-slot="{ id }" etiqueta="Correo">
          <UiEntrada :id="id" v-model="email" type="email" class="!h-11" />
        </UiCampo>

        <UiCampo v-slot="{ id }" etiqueta="Contraseña">
          <UiEntrada :id="id" v-model="password" type="password" class="!h-11" />
        </UiCampo>

        <div v-if="error" class="aviso rounded-[--radius-sm] border px-3 py-2 text-xs">
          <p>{{ error }}</p>
          <div v-if="faltaVerificar" class="mt-2">
            <p v-if="reenviado" class="text-ink-muted">
              Listo, le mandamos otro correo a {{ email }}.
            </p>
            <button
              v-else
              type="button"
              class="underline underline-offset-2"
              :disabled="reenviando"
              @click="reenviar"
            >
              {{ reenviando ? 'Mandando…' : 'Mandarme el correo otra vez' }}
            </button>
          </div>
        </div>

        <UiBoton type="submit" :cargando="cargando" class="!h-11 w-full">Entrar</UiBoton>
      </form>

      <div class="mt-6 flex flex-col gap-2 text-sm">
        <NuxtLink to="/recuperar" class="text-ink-muted hover:text-ink">
          Olvidé mi contraseña
        </NuxtLink>
        <p class="text-ink-muted">
          ¿No tienes cuenta?
          <NuxtLink
            :to="ruta.query.destino ? `/registro?destino=${encodeURIComponent(String(ruta.query.destino))}` : '/registro'"
            class="text-primary hover:underline"
          >
            Crea una
          </NuxtLink>
        </p>
      </div>
    </div>
  </div>
</template>
