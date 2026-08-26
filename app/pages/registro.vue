<script setup lang="ts">
definePageMeta({ layout: false })
useHead({ title: 'Crear cuenta · Gestor de Fincas' })

const ruta = useRoute()
const { loggedIn } = useUserSession()
if (loggedIn.value) await navigateTo('/paseos')

const form = reactive({ nombre: '', email: '', password: '' })
const errores = ref<Record<string, string>>({})
const errorGeneral = ref<string | null>(null)
const cargando = ref(false)
const listo = ref(false)

/** Si viene de una invitación, se vuelve a ella después de verificar */
const destino = computed(() => (ruta.query.destino as string) || '')

async function crear() {
  errores.value = {}
  errorGeneral.value = null
  cargando.value = true
  try {
    await $fetch('/api/auth/registro', { method: 'POST', body: form })
    listo.value = true
  } catch (e: any) {
    errores.value = camposConError(e)
    if (!Object.keys(errores.value).length) {
      errorGeneral.value = mensajeError(e, 'No pudimos crear la cuenta. Intenta de nuevo.')
    }
  } finally {
    cargando.value = false
  }
}
</script>

<template>
  <div class="relative grid min-h-dvh place-items-center bg-paper px-5 py-12 text-ink">
    <div class="w-full max-w-sm">
      <template v-if="listo">
        <h1 class="font-display text-3xl">Revisa tu correo</h1>
        <p class="mt-3 text-sm text-ink-muted">
          Le mandamos un mensaje a <strong class="text-ink">{{ form.email }}</strong> con un enlace
          para confirmar la cuenta. Sirve por 24 horas.
        </p>
        <p class="mt-4 text-xs text-ink-subtle">
          Si no llega en unos minutos, mira en spam. Desde la pantalla de entrada puedes pedir otro.
        </p>
        <NuxtLink to="/entrar" class="mt-6 inline-block text-sm text-primary hover:underline">
          Ir a entrar
        </NuxtLink>
      </template>

      <template v-else>
        <h1 class="font-display text-3xl">Crear cuenta</h1>
        <p class="mt-2 text-sm text-ink-muted">
          Vas a poder organizar tus propios paseos e invitar a quien quieras a ayudarte.
        </p>

        <form class="mt-8 flex flex-col gap-4" @submit.prevent="crear">
          <UiCampo v-slot="{ id, invalido }" etiqueta="Nombre" :error="errores.nombre" requerido>
            <UiEntrada :id="id" v-model="form.nombre" :invalido="invalido" class="!h-11" />
          </UiCampo>

          <UiCampo v-slot="{ id, invalido }" etiqueta="Correo" :error="errores.email" requerido>
            <UiEntrada :id="id" v-model="form.email" :invalido="invalido" type="email" class="!h-11" />
          </UiCampo>

          <UiCampo
            v-slot="{ id, invalido }"
            etiqueta="Contraseña"
            :error="errores.password"
            ayuda="Mínimo 8 caracteres"
            requerido
          >
            <UiEntrada :id="id" v-model="form.password" :invalido="invalido" type="password" class="!h-11" />
          </UiCampo>

          <p v-if="errorGeneral" class="aviso rounded-(--radius-sm) border px-3 py-2 text-xs">
            {{ errorGeneral }}
          </p>

          <UiBoton type="submit" :cargando="cargando" class="!h-11 w-full">Crear cuenta</UiBoton>
        </form>

        <p class="mt-6 text-sm text-ink-muted">
          ¿Ya tienes cuenta?
          <NuxtLink :to="destino ? `/entrar?destino=${encodeURIComponent(destino)}` : '/entrar'" class="text-primary hover:underline">
            Entra
          </NuxtLink>
        </p>
      </template>
    </div>
  </div>
</template>
