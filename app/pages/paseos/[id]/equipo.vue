<script setup lang="ts">
const ruta = useRoute()
const paseoId = computed(() => Number(ruta.params.id))

const { data: equipo, refresh } = await useFetch(() => `/api/paseos/${paseoId.value}/equipo`)

// Ver cuándo alguien acepta una invitación sin recargar
useRefrescoVivo([refresh], { segundos: 20 })

const email = ref('')
const invitando = ref(false)
const errores = ref<Record<string, string>>({})
const error = ref<string | null>(null)
const ultimoEnlace = ref<{ email: string; enlace: string; correoEnviado: boolean } | null>(null)
const copiado = ref(false)

async function invitar() {
  errores.value = {}
  error.value = null
  invitando.value = true
  try {
    const r = await $fetch<any>(`/api/paseos/${paseoId.value}/equipo/invitar`, {
      method: 'POST',
      body: { email: email.value }
    })
    ultimoEnlace.value = { email: r.email, enlace: r.enlace, correoEnviado: r.correoEnviado }
    email.value = ''
    await refresh()
  } catch (e) {
    errores.value = camposConError(e)
    if (!Object.keys(errores.value).length) {
      error.value = mensajeError(e, 'No pudimos mandar la invitación.')
    }
  } finally {
    invitando.value = false
  }
}

async function copiar(texto: string) {
  await navigator.clipboard.writeText(texto)
  copiado.value = true
  setTimeout(() => (copiado.value = false), 2000)
}

async function sacar(usuarioId: number, nombre: string) {
  if (!confirm(`¿Le quito el acceso a ${nombre}? Deja de ver este paseo.`)) return
  await $fetch(`/api/paseos/${paseoId.value}/equipo/${usuarioId}`, { method: 'DELETE' })
  await refresh()
}

async function revocar(invitacionId: number) {
  await $fetch(`/api/paseos/${paseoId.value}/equipo/invitacion/${invitacionId}`, {
    method: 'DELETE'
  })
  await refresh()
}
</script>

<template>
  <div v-if="equipo" class="flex flex-col gap-6">
    <UiTarjeta titulo="Invitar a alguien">
      <form class="flex flex-wrap items-end gap-3" @submit.prevent="invitar">
        <UiCampo
          v-slot="{ id, invalido }"
          etiqueta="Correo"
          :error="errores.email"
          ayuda="Le llega un enlace por correo. Sirve por 7 días"
          class="min-w-64 flex-1"
        >
          <UiEntrada :id="id" v-model="email" :invalido="invalido" type="email" />
        </UiCampo>
        <div class="pb-6">
          <UiBoton type="submit" :cargando="invitando" :disabled="!email">Invitar</UiBoton>
        </div>
      </form>

      <p v-if="error" class="aviso mt-3 rounded-[--radius-sm] border px-3 py-2 text-xs">
        {{ error }}
      </p>

      <!-- El enlace se muestra siempre, no solo cuando el correo falla: si no
           llega a la bandeja, la invitación no queda inservible -->
      <div v-if="ultimoEnlace" class="mt-4 rounded-[--radius-sm] border border-line bg-sunken p-3">
        <p class="text-xs">
          <template v-if="ultimoEnlace.correoEnviado">
            Le salió un correo a <strong>{{ ultimoEnlace.email }}</strong>.
          </template>
          <template v-else>
            <span class="text-warning-subtle-fg">
              No pudimos mandar el correo a {{ ultimoEnlace.email }}.
            </span>
          </template>
          También puedes mandarle este enlace por WhatsApp:
        </p>
        <div class="mt-2 flex flex-wrap items-center gap-2">
          <code class="flex-1 truncate rounded-[--radius-sm] bg-surface px-2 py-1.5 font-mono text-2xs">
            {{ ultimoEnlace.enlace }}
          </code>
          <UiBoton variante="secundario" tamano="sm" @click="copiar(ultimoEnlace.enlace)">
            {{ copiado ? 'Copiado' : 'Copiar' }}
          </UiBoton>
        </div>
      </div>
    </UiTarjeta>

    <UiTarjeta sin-relleno>
      <template #acciones>
        <span class="text-xs text-ink-muted">
          {{ equipo.colaboradores.length + 1 }}
          {{ equipo.colaboradores.length + 1 === 1 ? 'persona' : 'personas' }}
        </span>
      </template>

      <ul class="divide-y divide-[--line]">
        <li class="flex flex-wrap items-center gap-3 px-5 py-3">
          <div class="flex-1">
            <p class="font-medium">
              {{ equipo.creador.nombre }}
              <span v-if="equipo.creador.id === equipo.yo" class="text-xs text-ink-subtle">· tú</span>
            </p>
            <p class="text-xs text-ink-muted">{{ equipo.creador.email }}</p>
          </div>
          <UiInsignia tono="primario">Creó el paseo</UiInsignia>
        </li>

        <li
          v-for="c in equipo.colaboradores"
          :key="c.id"
          class="flex flex-wrap items-center gap-3 px-5 py-3"
        >
          <div class="flex-1">
            <p class="font-medium">
              {{ c.nombre }}
              <span v-if="c.id === equipo.yo" class="text-xs text-ink-subtle">· tú</span>
            </p>
            <p class="text-xs text-ink-muted">
              {{ c.email }}
              <span class="text-ink-subtle">· entró {{ haceCuanto(c.aceptadoEn) }}</span>
            </p>
          </div>
          <UiBoton variante="peligro" tamano="sm" @click="sacar(c.id, c.nombre)">
            Quitar acceso
          </UiBoton>
        </li>
      </ul>
    </UiTarjeta>

    <UiTarjeta v-if="equipo.pendientes.length" titulo="Invitaciones sin responder" sin-relleno>
      <ul class="divide-y divide-[--line]">
        <li
          v-for="p in equipo.pendientes"
          :key="p.id"
          class="flex flex-wrap items-center gap-3 px-5 py-3"
        >
          <div class="flex-1">
            <p class="text-sm">{{ p.emailDestino }}</p>
            <p class="text-2xs text-ink-subtle">
              invitado {{ haceCuanto(p.createdAt) }} · vence {{ fechaCorta(String(p.expiraEn)) }}
            </p>
          </div>
          <UiBoton variante="fantasma" tamano="sm" @click="revocar(p.id)">Cancelar</UiBoton>
        </li>
      </ul>
    </UiTarjeta>

    <p class="text-xs text-ink-subtle">
      Todos los del equipo pueden hacer lo mismo: anotar fincas, confirmar gente, armar el mercado,
      llevar las cuentas, invitar a más gente y borrar el paseo. Al creador no se lo puede sacar.
    </p>
  </div>
</template>
