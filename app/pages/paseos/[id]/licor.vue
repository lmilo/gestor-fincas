<script setup lang="ts">
const ruta = useRoute()
const paseoId = computed(() => Number(ruta.params.id))
const { data: paseo } = usePaseoActual()

async function cambiarProrrateo(valor: string) {
  await $fetch(`/api/paseos/${paseoId.value}`, {
    method: 'PATCH',
    body: { prorrateoLicor: valor }
  })
  await refrescarPaseo(paseoId.value)
}
</script>

<template>
  <div class="flex flex-col gap-6">
    <UiTarjeta v-if="paseo" titulo="Quién paga el licor">
      <div class="flex flex-wrap items-end gap-4">
        <UiCampo v-slot="{ id }" etiqueta="Reparto" class="w-72">
          <UiSelect
            :id="id"
            :model-value="paseo.prorrateoLicor"
            @update:model-value="(v) => cambiarProrrateo(String(v))"
          >
            <option v-for="(txt, val) in PRORRATEO_LICOR" :key="val" :value="val">{{ txt }}</option>
          </UiSelect>
        </UiCampo>
        <p class="pb-2 text-xs text-ink-muted">
          {{ paseo.conteo.bebedores }} de {{ paseo.conteo.confirmados }} confirmados marcaron que toman.
        </p>
      </div>
    </UiTarjeta>

    <ListaCompra tipo="licor" />
  </div>
</template>
