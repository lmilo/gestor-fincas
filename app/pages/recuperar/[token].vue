<script setup lang="ts">
definePageMeta({ layout: false })
useHead({ title: 'Contraseña nueva · Gestor de Fincas' })

const ruta = useRoute()
const { fetch: refrescarSesion } = useUserSession()

const password = ref('')
const errores = ref<Record<string, string>>({})
const error = ref<string | null>(null)
const cargando = ref(false)

async function guardar() {
  errores.value = {}
  error.value = null
  cargando.value = true
  try {
    await $fetch('/api/auth/cambiar-clave', {
      method: 'POST',
      body: { token: ruta.params.token, password: password.value }
    })
    await refrescarSesion()
    await navigateTo('/paseos')
  } catch (e) {
    errores.value = camposConError(e)
    if (!Object.keys(errores.value).length) {
      error.value = mensajeError(e, 'No pudimos cambiar la contraseña.')
    }
  } finally {
    cargando.value = false
  }
}
</script>

<template>
  <div class="relative grid min-h-dvh place-items-center bg-paper px-5 py-12 text-ink">
    <div class="w-full max-w-sm">
      <h1 class="font-display text-3xl">Contraseña nueva</h1>
      <p class="mt-2 text-sm text-ink-muted">Escríbela y entras de una.</p>

      <form class="mt-8 flex flex-col gap-4" @submit.prevent="guardar">
        <UiCampo
          v-slot="{ id, invalido }"
          etiqueta="Contraseña"
          :error="errores.password"
          ayuda="Mínimo 8 caracteres"
          requerido
        >
          <UiEntrada :id="id" v-model="password" :invalido="invalido" type="password" class="!h-11" />
        </UiCampo>
        <p v-if="error" class="aviso rounded-(--radius-sm) border px-3 py-2 text-xs">{{ error }}</p>
        <UiBoton type="submit" :cargando="cargando" class="!h-11 w-full">Guardar y entrar</UiBoton>
      </form>
    </div>
  </div>
</template>
