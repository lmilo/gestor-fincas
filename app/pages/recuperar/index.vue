<script setup lang="ts">
definePageMeta({ layout: false })
useHead({ title: 'Recuperar contraseña · Gestor de Fincas' })

const email = ref('')
const cargando = ref(false)
const listo = ref(false)
const error = ref<string | null>(null)

async function pedir() {
  error.value = null
  cargando.value = true
  try {
    await $fetch('/api/auth/recuperar', { method: 'POST', body: { email: email.value } })
    listo.value = true
  } catch (e) {
    error.value = mensajeError(e, 'No pudimos mandar el correo. Intenta de nuevo.')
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
        <!-- No se confirma si el correo existe: decirlo seria una forma de
             averiguar quien tiene cuenta aqui -->
        <p class="mt-3 text-sm text-ink-muted">
          Si <strong class="text-ink">{{ email }}</strong> tiene una cuenta, ya le salió un mensaje
          con el enlace para poner una contraseña nueva. Sirve por una hora.
        </p>
        <NuxtLink to="/entrar" class="mt-6 inline-block text-sm text-primary hover:underline">
          Volver
        </NuxtLink>
      </template>

      <template v-else>
        <h1 class="font-display text-3xl">Recuperar contraseña</h1>
        <p class="mt-2 text-sm text-ink-muted">
          Escribe tu correo y te mandamos un enlace para poner una nueva.
        </p>
        <form class="mt-8 flex flex-col gap-4" @submit.prevent="pedir">
          <UiCampo v-slot="{ id }" etiqueta="Correo" requerido>
            <UiEntrada :id="id" v-model="email" type="email" class="!h-11" />
          </UiCampo>
          <p v-if="error" class="aviso rounded-(--radius-sm) border px-3 py-2 text-xs">{{ error }}</p>
          <UiBoton type="submit" :cargando="cargando" class="!h-11 w-full">Mandar el enlace</UiBoton>
        </form>
        <NuxtLink to="/entrar" class="mt-6 inline-block text-sm text-ink-muted hover:text-ink">
          Volver a entrar
        </NuxtLink>
      </template>
    </div>
  </div>
</template>
