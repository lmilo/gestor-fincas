<script setup lang="ts">
const ruta = useRoute()
const paseoId = computed(() => Number(ruta.params.id))

const { data: liq, refresh } = await useFetch(() => `/api/paseos/${paseoId.value}/liquidacion`, {
  key: `liquidacion-${ruta.params.id}`
})

const { destellar, clase: claseDestello } = useDestello()

// Las cuentas cambian con cada pago que marque cualquiera del equipo
useRefrescoVivo([refresh, () => refrescarPaseo(paseoId.value)], { segundos: 15 })

async function marcarPago(huespedId: number, pagoRealizado: boolean) {
  await $fetch(`/api/paseos/${paseoId.value}/huespedes/${huespedId}`, {
    method: 'PATCH',
    body: { pagoRealizado }
  })
  await Promise.all([refresh(), refrescarPaseo(paseoId.value)])
  destellar(huespedId)
}

const residuoDe = (huespedId: number) =>
  (liq.value?.residuos ?? []).filter((r) => r.huespedId === huespedId)
</script>

<template>
  <div v-if="liq" class="flex flex-col gap-6">
    <div
      v-if="liq.avisos.sinFinca || liq.avisos.mercadoSinPrecio || liq.avisos.licorSinPrecio"
      class="aviso flex flex-col gap-1 rounded-[--radius] border px-4 py-3 text-xs"
    >
      <p class="font-medium">Estas cuentas todavía están incompletas</p>
      <p v-if="liq.avisos.sinFinca">· No hay finca elegida, así que el arriendo no está sumando.</p>
      <p v-if="liq.avisos.mercadoSinPrecio">
        · {{ liq.avisos.mercadoSinPrecio }} productos de mercado no tienen precio en ninguna tienda.
      </p>
      <p v-if="liq.avisos.licorSinPrecio">
        · {{ liq.avisos.licorSinPrecio }} productos de licor no tienen precio en ninguna tienda.
      </p>
    </div>

    <BandaBalance
      :conceptos="[
        { etiqueta: liq.finca ? `Finca · ${liq.finca.nombre}` : 'Finca', valor: liq.costos.finca, incompleto: liq.avisos.sinFinca },
        { etiqueta: 'Mercado', valor: liq.costos.mercado, nota: liq.avisos.mercadoSinPrecio ? `faltan ${liq.avisos.mercadoSinPrecio} precios` : undefined, incompleto: liq.avisos.mercadoSinPrecio > 0 },
        { etiqueta: 'Licor', valor: liq.costos.licor, nota: liq.avisos.licorSinPrecio ? `faltan ${liq.avisos.licorSinPrecio} precios` : `${liq.bebedores} toman`, incompleto: liq.avisos.licorSinPrecio > 0 },
        { etiqueta: 'Transporte', valor: liq.costos.transporte }
      ]"
      cierre-etiqueta="Costo del paseo"
      :cierre-valor="liq.costos.total"
      :cierre-nota="`${pesos(liq.confirmados ? Math.round(liq.costos.total / liq.confirmados) : 0)} por persona`"
    >
      <div class="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <p>
          <span class="text-ink-muted">Recaudado</span>
          <span class="cifra ml-2 text-success-subtle-fg">{{ pesos(liq.recaudado) }}</span>
          <span class="ml-1 text-xs text-ink-subtle">
            de {{ liq.lineas.filter((l) => l.pagoRealizado).length }} de {{ liq.lineas.length }} personas
          </span>
        </p>
        <p v-if="liq.pendiente > 0">
          <span class="text-ink-muted">Falta por recoger</span>
          <span class="cifra ml-2">{{ pesos(liq.pendiente) }}</span>
        </p>
        <p v-else-if="liq.lineas.length" class="text-success-subtle-fg">Todo el mundo pagó.</p>
      </div>
    </BandaBalance>

    <UiTarjeta sin-relleno>
      <UiVacio
        v-if="!liq.lineas.length"
        titulo="Todavía no hay a quién cobrarle"
        descripcion="Confirma huéspedes y las cuentas aparecen solas."
      />

      <UiTabla v-else>
        <thead>
          <tr class="border-b border-line bg-sunken text-xs tracking-wide text-ink-muted uppercase">
            <th class="px-4 py-2.5 text-left font-medium">Huésped</th>
            <th class="px-4 py-2.5 text-right font-medium">Finca</th>
            <th class="px-4 py-2.5 text-right font-medium">Mercado</th>
            <th class="px-4 py-2.5 text-right font-medium">Licor</th>
            <th class="px-4 py-2.5 text-right font-medium">Transporte</th>
            <th class="px-4 py-2.5 text-right font-medium">Total</th>
            <th class="px-4 py-2.5 text-center font-medium">Pagó</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="l in liq.lineas"
            :key="l.huespedId"
            class="border-b border-line transicion-suave hover:bg-sunken"
            :class="claseDestello(l.huespedId)"
          >
            <td class="px-4 py-2.5">
              {{ l.nombre }}
              <span
                v-for="(r, k) in residuoDe(l.huespedId)"
                :key="k"
                class="ml-1 text-2xs text-ink-subtle"
                :title="`Al dividir ${r.concepto} sobró un peso suelto y le tocó a esta persona`"
              >
                +{{ r.pesos }}
              </span>
            </td>
            <td class="tabular px-4 py-2.5 text-right">{{ pesos(l.finca) }}</td>
            <td class="tabular px-4 py-2.5 text-right">{{ pesos(l.mercado) }}</td>
            <td class="tabular px-4 py-2.5 text-right" :class="l.licor ? '' : 'text-ink-subtle'">
              {{ pesos(l.licor) }}
            </td>
            <td class="tabular px-4 py-2.5 text-right" :class="l.transporte ? '' : 'text-ink-subtle'">
              {{ pesos(l.transporte) }}
            </td>
            <td class="tabular px-4 py-2.5 text-right font-semibold">{{ pesos(l.total) }}</td>
            <td class="px-4 py-2.5 text-center">
              <input
                type="checkbox"
                class="size-4 accent-primary"
                :checked="l.pagoRealizado"
                :aria-label="`Marcar pago de ${l.nombre}`"
                @change="marcarPago(l.huespedId, ($event.target as HTMLInputElement).checked)"
              >
            </td>
          </tr>
        </tbody>
        <tfoot>
          <tr class="regla-total font-semibold">
            <td class="px-4 py-3">Total</td>
            <td class="tabular px-4 py-3 text-right">{{ pesos(liq.costos.finca) }}</td>
            <td class="tabular px-4 py-3 text-right">{{ pesos(liq.costos.mercado) }}</td>
            <td class="tabular px-4 py-3 text-right">{{ pesos(liq.costos.licor) }}</td>
            <td class="tabular px-4 py-3 text-right">{{ pesos(liq.costos.transporte) }}</td>
            <td class="tabular px-4 py-3 text-right">{{ pesos(liq.costos.total) }}</td>
            <td class="px-4 py-3 text-center text-xs font-normal text-ink-muted">
              {{ liq.lineas.filter((l) => l.pagoRealizado).length }}/{{ liq.lineas.length }}
            </td>
          </tr>
        </tfoot>
      </UiTabla>
    </UiTarjeta>

    <p v-if="liq.residuos.length" class="text-xs text-ink-subtle">
      Al repartir en partes iguales sobran pesos sueltos que no se pueden partir. Se reparten de a uno
      entre los primeros en orden alfabético, marcados con «+», para que la suma de las cuotas dé
      exactamente el costo del paseo.
    </p>
  </div>
</template>
