<script setup lang="ts">
definePageMeta({ layout: false })
useHead({ title: 'Confirmando tu correo · Gestor de Fincas' })

const ruta = useRoute()
const { fetch: refrescarSesion } = useUserSession()

const estado = ref<'verificando' | 'listo' | 'error'>('verificando')
const mensaje = ref('')

onMounted(async () => {
  try {
    await $fetch('/api/auth/verificar', { method: 'POST', body: { token: ruta.params.token } })
    await refrescarSesion()
    estado.value = 'listo'
    // Un momento para que se lea el mensaje antes de saltar
    setTimeout(() => navigateTo((ruta.query.destino as string) || '/paseos'), 1200)
  } catch (e) {
    mensaje.value = mensajeError(e, 'Ese enlace ya no sirve.')
    estado.value = 'error'
  }
})
</script>

<template>
  <div class="relative grid min-h-dvh place-items-center bg-paper px-5 text-ink">
    <div class="max-w-sm text-center">
      <p v-if="estado === 'verificando'" class="text-sm text-ink-muted">Confirmando…</p>
      <template v-else-if="estado === 'listo'">
        <h1 class="font-display text-3xl">Correo confirmado</h1>
        <p class="mt-3 text-sm text-ink-muted">Ya estás dentro. Te llevamos a tus paseos.</p>
      </template>
      <template v-else>
        <h1 class="font-display text-3xl">Este enlace ya no sirve</h1>
        <p class="mt-3 text-sm text-ink-muted">{{ mensaje }}</p>
        <NuxtLink to="/entrar" class="mt-6 inline-block text-sm text-primary hover:underline">
          Pedir uno nuevo
        </NuxtLink>
      </template>
    </div>
  </div>
</template>
