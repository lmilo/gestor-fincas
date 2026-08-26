<script setup lang="ts">
const ruta = useRoute()
const paseoId = computed(() => Number(ruta.params.id))

const { data: liq, refresh } = await useFetch(() => `/api/paseos/${paseoId.value}/liquidacion`, {
  key: `liquidacion-${ruta.params.id}`
})

const { destellar, clase: claseDestello } = useDestello()

/** Qué huésped tiene los abonos abiertos */
const abonosDe = ref<number | null>(null)

/** En móvil el desglose por concepto se abre a demanda: no caben 9 columnas */
const desgloseDe = ref<number | null>(null)

// Las cuentas cambian con cada pago que marque cualquiera del equipo
useRefrescoVivo([refresh, () => refrescarPaseo(paseoId.value)], {
  segundos: 15,
  // Con los abonos abiertos hay un formulario a medio llenar
  pausado: () => abonosDe.value !== null
})

async function marcarPago(huespedId: number, pagoRealizado: boolean) {
  await $fetch(`/api/paseos/${paseoId.value}/huespedes/${huespedId}`, {
    method: 'PATCH',
    body: { pagoRealizado }
  })
  await Promise.all([refresh(), refrescarPaseo(paseoId.value)])
  destellar(huespedId)
}

/**
 * Marcado como saldado pero con saldo pendiente.
 *
 * Pasa cuando la cuota sube despues de que alguien quedo al dia: entra un precio
 * nuevo, se confirma otro huesped, cambia la finca. La marca se sincroniza al
 * mover un abono y no en cada lectura —un GET no deberia escribir, y esta
 * pantalla se refresca cada quince segundos— asi que se dice en pantalla en vez
 * de dejar dos cifras contradiciendose en la misma fila.
 */
const cuotaSubio = (l: { pagoRealizado: boolean; saldo: number }) =>
  l.pagoRealizado && l.saldo > 0

const residuoDe = (huespedId: number) =>
  (liq.value?.residuos ?? []).filter((r) => r.huespedId === huespedId)

/**
 * Lo que saldria por persona si todo costara exactamente lo presupuestado.
 *
 * Es una referencia y se dice que lo es: la cuota que se cobra sale del gasto
 * real. Cobrar sobre el presupuesto deja la plata mal repartida en las dos
 * direcciones —si se gasta menos alguien se queda con plata ajena, si se gasta
 * mas falta y hay que volver a pedir— y el presupuesto esta para avisar, no
 * para cobrar.
 */
const estimadoPorPresupuesto = computed(() => {
  const p = liq.value?.presupuestos
  if (!p || !liq.value?.confirmados) return null

  const puestos = [p.finca, p.mercado, p.licor, p.transporte].filter((x) => x.presupuesto > 0)
  if (!puestos.length) return null

  const total = puestos.reduce((a, x) => a + x.presupuesto, 0)
  return {
    total,
    porPersona: Math.round(total / liq.value.confirmados),
    // Con secciones sin techo, el estimado no cubre el paseo completo
    secciones: puestos.length,
    completo: puestos.length === 4
  }
})
</script>

<template>
  <div v-if="liq" class="flex flex-col gap-6">
    <div
      v-if="liq.avisos.sinFinca || liq.avisos.mercadoSinPrecio || liq.avisos.licorSinPrecio"
      class="aviso flex flex-col gap-1 rounded-(--radius) border px-4 py-3 text-xs"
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
      <div class="flex flex-wrap items-baseline gap-x-6 gap-y-1">
        <p>
          <span class="text-ink-muted">Recogido</span>
          <span class="cifra ml-2 text-success-subtle-fg">{{ pesos(liq.recaudado) }}</span>
        </p>
        <p v-if="liq.balance.falta > 0">
          <span class="text-ink-muted">Falta</span>
          <span class="cifra ml-2 text-warning-subtle-fg">{{ pesos(liq.balance.falta) }}</span>
        </p>
        <!-- Falta y sobra se muestran aparte: dos personas pueden deber
             mientras a una hay que devolverle, y un neto lo esconderia -->
        <p v-if="liq.balance.sobra > 0">
          <span class="text-ink-muted">Hay que devolver</span>
          <span class="cifra ml-2 text-primary">{{ pesos(liq.balance.sobra) }}</span>
        </p>
        <p
          v-if="liq.lineas.length && liq.balance.falta === 0 && liq.balance.sobra === 0"
          class="text-success-subtle-fg"
        >
          Las cuentas están saldadas.
        </p>
        <p class="text-xs text-ink-subtle">
          {{ liq.balance.alDia }} de {{ liq.lineas.length }} al día
        </p>
      </div>

      <div v-if="estimadoPorPresupuesto" class="mt-2 border-t border-line pt-2 text-xs">
        <p class="text-ink-muted">
          <span class="tracking-wide text-ink-subtle uppercase">Estimado</span>
          Si todo costara lo presupuestado
          <span class="cifra mx-1 text-ink">{{ pesos(estimadoPorPresupuesto.total) }}</span>
          serían
          <span class="cifra mx-1 text-ink">{{ pesos(estimadoPorPresupuesto.porPersona) }}</span>
          por persona.
          <template v-if="!estimadoPorPresupuesto.completo">
            Va sobre {{ estimadoPorPresupuesto.secciones }} de las 4 secciones: las que no tienen
            techo puesto no entran.
          </template>
          <span class="text-ink-subtle">
            Lo que se cobra sigue siendo el gasto real, no esta cuenta.
          </span>
        </p>
      </div>
    </BandaBalance>

    <UiTarjeta sin-relleno>
      <UiVacio
        v-if="!liq.lineas.length"
        titulo="Todavía no hay a quién cobrarle"
        descripcion="Confirma huéspedes y las cuentas aparecen solas."
      />

      <!-- Móvil: nueve columnas no caben en un teléfono, y esta pantalla se mira
           casi siempre desde el teléfono. Lo que importa parado en la finca es
           cuánto le toca, cuánto ha puesto y cuánto falta; el desglose por
           concepto se abre a demanda. -->
      <ul v-else class="divide-y divide-(--line) md:hidden">
        <li v-for="l in liq.lineas" :key="l.huespedId" :class="claseDestello(l.huespedId)">
          <div class="flex flex-col gap-3 px-4 py-3">
            <div class="flex items-start justify-between gap-3">
              <button
                type="button"
                class="group flex items-center gap-1.5 text-left font-medium"
                :aria-expanded="desgloseDe === l.huespedId"
                @click="desgloseDe = desgloseDe === l.huespedId ? null : l.huespedId"
              >
                <svg
                  viewBox="0 0 24 24"
                  class="size-3 shrink-0 text-ink-subtle transition-transform"
                  :class="desgloseDe === l.huespedId ? 'rotate-90' : ''"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2.5"
                  aria-hidden="true"
                >
                  <path d="M9 6l6 6-6 6" stroke-linecap="round" stroke-linejoin="round" />
                </svg>
                <span class="group-hover:underline">{{ l.nombre }}</span>
                <span
                  v-for="(r, k) in residuoDe(l.huespedId)"
                  :key="k"
                  class="text-2xs text-ink-subtle"
                >+{{ r.pesos }}</span>
              </button>

              <label class="flex shrink-0 items-center gap-2 text-xs text-ink-muted">
                <input
                  type="checkbox"
                  class="size-4 accent-primary"
                  :checked="l.pagoRealizado"
                  :aria-label="`Marcar la cuenta de ${l.nombre} como saldada`"
                  @change="marcarPago(l.huespedId, ($event.target as HTMLInputElement).checked)"
                >
                <span :class="cuotaSubio(l) ? 'text-warning-subtle-fg' : ''">
                  {{ cuotaSubio(l) ? 'subió la cuota' : 'Saldado' }}
                </span>
              </label>
            </div>

            <div class="grid grid-cols-3 gap-2 text-sm">
              <div>
                <p class="text-2xs tracking-wide text-ink-subtle uppercase">Le toca</p>
                <p class="tabular font-semibold">{{ pesos(l.total) }}</p>
              </div>
              <div>
                <p class="text-2xs tracking-wide text-ink-subtle uppercase">Ha puesto</p>
                <p class="tabular" :class="l.abonado ? '' : 'text-ink-subtle'">
                  {{ pesos(l.abonado) }}
                </p>
              </div>
              <div>
                <p class="text-2xs tracking-wide text-ink-subtle uppercase">
                  {{ l.saldo < 0 ? 'Le sobra' : 'Falta' }}
                </p>
                <p
                  class="tabular"
                  :class="l.saldo > 0 ? 'text-warning-subtle-fg' : l.saldo < 0 ? 'text-primary' : 'text-success-subtle-fg'"
                >
                  <template v-if="l.saldo === 0">al día</template>
                  <template v-else>{{ pesos(Math.abs(l.saldo)) }}</template>
                </p>
              </div>
            </div>

            <div v-if="desgloseDe === l.huespedId" class="flex flex-wrap gap-x-5 gap-y-1 text-xs text-ink-muted">
              <span>Finca <span class="tabular text-ink">{{ pesos(l.finca) }}</span></span>
              <span>Mercado <span class="tabular text-ink">{{ pesos(l.mercado) }}</span></span>
              <span>Licor <span class="tabular" :class="l.licor ? 'text-ink' : ''">{{ pesos(l.licor) }}</span></span>
              <span>Transporte <span class="tabular" :class="l.transporte ? 'text-ink' : ''">{{ pesos(l.transporte) }}</span></span>
            </div>

            <UiBoton
              variante="fantasma"
              tamano="sm"
              class="self-start"
              @click="abonosDe = abonosDe === l.huespedId ? null : l.huespedId"
            >
              {{ abonosDe === l.huespedId ? 'Cerrar abonos' : 'Abonos' }}
            </UiBoton>
          </div>

          <div v-if="abonosDe === l.huespedId" class="border-t border-line bg-sunken px-4 py-4">
            <AbonosHuesped :huesped="l" @cambio="refresh()" @cerrar="abonosDe = null" />
          </div>
        </li>
      </ul>

      <UiTabla v-if="liq.lineas.length" class="hidden md:block">
        <thead>
          <tr class="border-b border-line bg-sunken text-xs tracking-wide text-ink-muted uppercase">
            <th class="px-4 py-2.5 text-left font-medium">Huésped</th>
            <th class="px-4 py-2.5 text-center font-medium">Finca</th>
            <th class="px-4 py-2.5 text-center font-medium">Mercado</th>
            <th class="px-4 py-2.5 text-center font-medium">Licor</th>
            <th class="px-4 py-2.5 text-center font-medium">Transporte</th>
            <th class="px-4 py-2.5 text-center font-medium">Le toca</th>
            <th class="px-4 py-2.5 text-center font-medium">Ha puesto</th>
            <th class="px-4 py-2.5 text-center font-medium">Falta / sobra</th>
            <th class="px-4 py-2.5 text-center font-medium">Saldado</th>
          </tr>
        </thead>
        <tbody>
          <template v-for="l in liq.lineas" :key="l.huespedId">
          <tr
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
            <td class="tabular px-4 py-2.5 text-center">{{ pesos(l.finca) }}</td>
            <td class="tabular px-4 py-2.5 text-center">{{ pesos(l.mercado) }}</td>
            <td class="tabular px-4 py-2.5 text-center" :class="l.licor ? '' : 'text-ink-subtle'">
              {{ pesos(l.licor) }}
            </td>
            <td class="tabular px-4 py-2.5 text-center" :class="l.transporte ? '' : 'text-ink-subtle'">
              {{ pesos(l.transporte) }}
            </td>
            <td class="tabular px-4 py-2.5 text-center font-semibold">{{ pesos(l.total) }}</td>
            <td class="px-4 py-2.5 text-center">
              <button
                type="button"
                class="tabular hover:underline"
                :class="l.abonado ? '' : 'text-ink-subtle'"
                title="Ver y registrar abonos"
                @click="abonosDe = abonosDe === l.huespedId ? null : l.huespedId"
              >
                {{ pesos(l.abonado) }}
              </button>
            </td>
            <td
              class="tabular px-4 py-2.5 text-center"
              :class="l.saldo > 0 ? 'text-warning-subtle-fg' : l.saldo < 0 ? 'text-primary' : 'text-success-subtle-fg'"
            >
              <template v-if="l.saldo === 0">al día</template>
              <template v-else>
                {{ l.saldo > 0 ? '' : '+' }}{{ pesos(Math.abs(l.saldo)) }}
              </template>
            </td>
            <td class="px-4 py-2.5 text-center">
              <input
                type="checkbox"
                class="size-4 accent-primary"
                :checked="l.pagoRealizado"
                :aria-label="`Marcar la cuenta de ${l.nombre} como saldada`"
                @change="marcarPago(l.huespedId, ($event.target as HTMLInputElement).checked)"
              >
              <div v-if="cuotaSubio(l)" class="text-2xs text-warning-subtle-fg">
                subió la cuota
              </div>
            </td>
          </tr>
          <tr v-if="abonosDe === l.huespedId" class="border-b border-line bg-sunken">
            <td colspan="9" class="px-4 py-4">
              <AbonosHuesped :huesped="l" @cambio="refresh()" @cerrar="abonosDe = null" />
            </td>
          </tr>
          </template>
        </tbody>
        <tfoot>
          <tr class="regla-total font-semibold">
            <td class="px-4 py-3">Total</td>
            <td class="tabular px-4 py-3 text-center">{{ pesos(liq.costos.finca) }}</td>
            <td class="tabular px-4 py-3 text-center">{{ pesos(liq.costos.mercado) }}</td>
            <td class="tabular px-4 py-3 text-center">{{ pesos(liq.costos.licor) }}</td>
            <td class="tabular px-4 py-3 text-center">{{ pesos(liq.costos.transporte) }}</td>
            <td class="tabular px-4 py-3 text-center">{{ pesos(liq.costos.total) }}</td>
            <td class="tabular px-4 py-3 text-center">{{ pesos(liq.recaudado) }}</td>
            <td class="tabular px-4 py-3 text-center">
              <span v-if="liq.balance.falta" class="text-warning-subtle-fg">
                {{ pesos(liq.balance.falta) }}
              </span>
              <span v-else class="text-success-subtle-fg">al día</span>
            </td>
            <td class="px-4 py-3 text-center text-xs font-normal text-ink-muted">
              {{ liq.lineas.filter((l) => l.pagoRealizado).length }}/{{ liq.lineas.length }}
            </td>
          </tr>
        </tfoot>
      </UiTabla>
    </UiTarjeta>

    <p v-if="liq.lineas.length" class="text-xs text-ink-subtle">
      «Saldado» se marca solo cuando los abonos anotados cubren la cuota, y se desmarca si se borra
      uno. A quien pagó por fuera y no tiene abonos anotados se le marca a mano. Si dice «subió la
      cuota» es que quedó al día y después entró un gasto nuevo: lo que falta es la diferencia.
    </p>

    <p v-if="liq.residuos.length" class="text-xs text-ink-subtle">
      Al repartir en partes iguales sobran pesos sueltos que no se pueden partir. Se reparten de a uno
      entre los primeros en orden alfabético, marcados con «+», para que la suma de las cuotas dé
      exactamente el costo del paseo.
    </p>
  </div>
</template>
