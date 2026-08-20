<script setup lang="ts">
const { user, clear } = useUserSession()
const ruta = useRoute()

const NAV = [
  { a: '/paseos', texto: 'Paseos' },
  { a: '/fincas', texto: 'Fincas' },
  { a: '/productos', texto: 'Productos' }
]

function activo(a: string) {
  return ruta.path === a || ruta.path.startsWith(`${a}/`)
}

async function salir() {
  await clear()
  await navigateTo('/entrar')
}
</script>

<template>
  <div class="min-h-dvh bg-paper text-ink">
    <header
      class="sticky top-0 border-b border-line bg-paper/85 backdrop-blur"
      :style="{ zIndex: 'var(--z-sticky)' }"
    >
      <div class="mx-auto flex h-14 max-w-[--container-app] items-center gap-6 px-4 sm:px-6">
        <NuxtLink to="/paseos" class="font-display text-lg whitespace-nowrap">
          Gestor de Fincas
        </NuxtLink>

        <nav class="flex flex-1 items-center gap-1 overflow-x-auto">
          <NuxtLink
            v-for="i in NAV"
            :key="i.a"
            :to="i.a"
            class="rounded-[--radius-sm] px-3 py-1.5 text-sm transicion-suave"
            :class="activo(i.a) ? 'bg-sunken font-medium text-ink' : 'text-ink-muted hover:text-ink'"
          >
            {{ i.texto }}
          </NuxtLink>
        </nav>

        <div class="flex items-center gap-1">
          <UiModoColor />
          <NuxtLink
            to="/cuenta"
            class="rounded-[--radius-sm] px-2.5 py-1.5 text-xs transicion-suave hover:bg-sunken"
            :class="ruta.path === '/cuenta' ? 'bg-sunken font-medium text-ink' : 'text-ink-muted hover:text-ink'"
            :title="user?.email"
          >
            {{ user?.nombre ?? 'Mi cuenta' }}
          </NuxtLink>
          <button
            type="button"
            class="rounded-[--radius-sm] px-2.5 py-1.5 text-xs text-ink-muted transicion-suave hover:bg-sunken hover:text-ink"
            @click="salir"
          >
            Salir
          </button>
        </div>
      </div>
    </header>

    <main class="relative mx-auto max-w-[--container-app] px-4 py-8 sm:px-6">
      <slot />
    </main>
  </div>
</template>
