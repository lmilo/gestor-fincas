<script setup lang="ts">
definePageMeta({ layout: 'app', middleware: 'auth' })
useHead({ title: 'Mi cuenta · Gestor de Fincas' })

const { data: cuenta, refresh } = await useFetch('/api/cuenta')
const { fetch: refrescarSesion } = useUserSession()

const nombre = ref('')
watchEffect(() => { if (cuenta.value) nombre.value = cuenta.value.nombre })

const guardandoNombre = ref(false)
const nombreListo = ref(false)

const clave = reactive({ actual: '', nueva: '' })
const erroresClave = ref<Record<string, string>>({})
const errorClave = ref<string | null>(null)
const guardandoClave = ref(false)
const claveLista = ref(false)

async function guardarNombre() {
  guardandoNombre.value = true
  nombreListo.value = false
  try {
    await $fetch('/api/cuenta', { method: 'PATCH', body: { nombre: nombre.value } })
    await Promise.all([refresh(), refrescarSesion()])
    nombreListo.value = true
    setTimeout(() => (nombreListo.value = false), 2500)
  } finally {
    guardandoNombre.value = false
  }
}

async function guardarClave() {
  erroresClave.value = {}
  errorClave.value = null
  claveLista.value = false
  guardandoClave.value = true
  try {
    await $fetch('/api/cuenta/clave', { method: 'POST', body: clave })
    clave.actual = ''
    clave.nueva = ''
    claveLista.value = true
    setTimeout(() => (claveLista.value = false), 2500)
  } catch (e) {
    erroresClave.value = camposConError(e)
    if (!Object.keys(erroresClave.value).length) {
      errorClave.value = mensajeError(e, 'No pudimos cambiar la contraseña.')
    }
  } finally {
    guardandoClave.value = false
  }
}
</script>

<template>
  <div v-if="cuenta" class="flex flex-col gap-6">
    <div>
      <h1 class="font-display text-2xl">Mi cuenta</h1>
      <p class="mt-1 text-sm text-ink-muted">
        Tu cuenta desde {{ fechaCorta(String(cuenta.createdAt)) }}.
      </p>
    </div>

    <UiTarjeta titulo="Datos">
      <form class="flex flex-wrap items-end gap-3" @submit.prevent="guardarNombre">
        <UiCampo v-slot="{ id }" etiqueta="Nombre" class="min-w-64 flex-1">
          <UiEntrada :id="id" v-model="nombre" />
        </UiCampo>
        <div class="pb-0.5">
          <UiBoton type="submit" :cargando="guardandoNombre" :disabled="nombre === cuenta.nombre">
            {{ nombreListo ? 'Guardado' : 'Guardar' }}
          </UiBoton>
        </div>
      </form>

      <dl class="mt-5 border-t border-line pt-4 text-sm">
        <dt class="text-xs text-ink-muted">Correo</dt>
        <dd class="mt-0.5 flex flex-wrap items-center gap-2">
          {{ cuenta.email }}
          <UiInsignia v-if="cuenta.emailVerificadoEn" tono="exito">Confirmado</UiInsignia>
          <UiInsignia v-else tono="atencion">Sin confirmar</UiInsignia>
        </dd>
        <dd class="mt-1 text-xs text-ink-subtle">
          El correo no se puede cambiar: es con lo que entras y a donde llegan las invitaciones.
        </dd>
      </dl>
    </UiTarjeta>

    <UiTarjeta titulo="Cambiar contraseña">
      <form class="grid gap-4 sm:grid-cols-3" @submit.prevent="guardarClave">
        <UiCampo v-slot="{ id, invalido }" etiqueta="Contraseña actual" :error="erroresClave.actual" requerido>
          <UiEntrada :id="id" v-model="clave.actual" :invalido="invalido" type="password" />
        </UiCampo>
        <UiCampo
          v-slot="{ id, invalido }"
          etiqueta="Contraseña nueva"
          :error="erroresClave.nueva"
          ayuda="Mínimo 8 caracteres"
          requerido
        >
          <UiEntrada :id="id" v-model="clave.nueva" :invalido="invalido" type="password" />
        </UiCampo>
        <div class="flex items-end pb-0.5">
          <UiBoton type="submit" :cargando="guardandoClave" :disabled="!clave.actual || !clave.nueva">
            {{ claveLista ? 'Cambiada' : 'Cambiar' }}
          </UiBoton>
        </div>
      </form>
      <p v-if="errorClave" class="aviso mt-3 rounded-[--radius-sm] border px-3 py-2 text-xs">
        {{ errorClave }}
      </p>
    </UiTarjeta>
  </div>
</template>
