import { and, eq, inArray } from 'drizzle-orm'
import { evaluarPresupuesto, liquidar } from './calculo'

/**
 * La liquidacion completa de un paseo, armada desde la base.
 *
 * Vive aparte del endpoint porque tambien la necesita el registro de abonos:
 * para saber si alguien ya quedo al dia hay que volver a repartir las cuentas,
 * y el reparto depende de cuanta gente hay confirmada y de que se compro.
 */
export async function liquidacionDe(paseoId: number) {
  const db = useDb()

  const [paseo, gente, vehiculosPaseo, mercado, licor, abonadoPorHuesped] = await Promise.all([
    cargarPaseo(paseoId),
    cargarGente(paseoId),
    cargarVehiculos(paseoId),
    armarLista(paseoId, 'mercado'),
    armarLista(paseoId, 'licor'),
    cargarAbonos(paseoId)
  ])

  const [elegida] = await db
    .select({
      nombre: fincas.nombre,
      valor: fincas.valor,
      modalidadValor: fincas.modalidadValor,
      valorNegociado: paseoFincas.valorNegociado
    })
    .from(paseoFincas)
    .innerJoin(fincas, eq(fincas.id, paseoFincas.fincaId))
    .where(and(eq(paseoFincas.paseoId, paseoId), eq(paseoFincas.estado, 'elegida')))
    .limit(1)

  const nochesPaseo = Math.max(1, noches(paseo.fechaInicio, paseo.fechaFin))
  const base = elegida ? (elegida.valorNegociado ?? elegida.valor) : 0
  const costoFinca = elegida?.modalidadValor === 'por_noche' ? base * nochesPaseo : base

  const liquidacion = liquidar({
    gente,
    parametros: {
      diasConsumo: paseo.diasConsumo,
      modoTransporte: paseo.modoTransporte,
      transporteMontoGlobal: paseo.transporteMontoGlobal,
      transporteValorPersona: paseo.transporteValorPersona,
      prorrateoLicor: paseo.prorrateoLicor
    },
    costoFinca,
    costoMercado: mercado.totalEfectivo,
    costoLicor: licor.totalEfectivo,
    vehiculos: vehiculosPaseo,
    abonadoPorHuesped
  })

  return {
    ...liquidacion,
    finca: elegida ? { nombre: elegida.nombre, costo: costoFinca } : null,
    /**
     * Los cuatro presupuestos, evaluados contra lo que va costando cada seccion.
     *
     * Aqui y no en cada pantalla porque es el unico sitio que conoce los cuatro
     * costos a la vez: el de transporte depende del modo de reparto y el de la
     * finca de cual quedo elegida, y duplicar esa logica en el cliente es
     * garantizar que un dia digan cosas distintas.
     *
     * Mercado y licor traen proyeccion —lo que costaria la lista completa— porque
     * ahi hay decisiones pendientes. Transporte y finca no: lo que hay es lo que
     * cuesta.
     */
    presupuestos: {
      mercado: mercado.presupuesto,
      licor: licor.presupuesto,
      transporte: evaluarPresupuesto(
        paseo.presupuestoTransporte,
        liquidacion.costos.transporte,
        liquidacion.costos.transporte
      ),
      finca: evaluarPresupuesto(paseo.presupuestoFinca, costoFinca, costoFinca)
    },
    // Lo que no tiene precio no suma, y callarlo haria pasar una cuota
    // incompleta por definitiva.
    avisos: {
      sinFinca: !elegida,
      mercadoSinPrecio: mercado.itemsSinNingunPrecio,
      licorSinPrecio: licor.itemsSinNingunPrecio
    }
  }
}

/**
 * Pone al dia la marca de «pago realizado» de quien lleva abonos anotados.
 *
 * Con abonos de por medio la marca deja de ser una nota a mano: si la plata que
 * entro cubre la cuota, la persona pago, y tener que acordarse de marcarlo
 * aparte era el paso que se olvidaba.
 *
 * `huespedId` es quien acaba de recibir o perder un abono. A esa persona la
 * marca sigue exactamente a la plata, incluso si le borraron el ultimo abono y
 * se queda en cero. A los demas solo se les toca si tienen abonos anotados: sin
 * ninguno, la casilla es lo unico que hay —los que pagaron por fuera y nadie
 * anoto— y no es de nadie mas moverla.
 */
export async function sincronizarPagoPorAbonos(paseoId: number, huespedId?: number) {
  const liq = await liquidacionDe(paseoId)
  const seguir = (l: (typeof liq.lineas)[number]) => l.abonado > 0 || l.huespedId === huespedId

  const cerrados = liq.lineas.filter((l) => seguir(l) && l.saldo <= 0 && !l.pagoRealizado)
  const abiertos = liq.lineas.filter((l) => seguir(l) && l.saldo > 0 && l.pagoRealizado)
  if (!cerrados.length && !abiertos.length) return

  const db = useDb()
  await Promise.all([
    cerrados.length
      ? db
          .update(huespedes)
          .set({ pagoRealizado: true, updatedAt: new Date() })
          .where(inArray(huespedes.id, cerrados.map((l) => l.huespedId)))
      : null,
    abiertos.length
      ? db
          .update(huespedes)
          .set({ pagoRealizado: false, updatedAt: new Date() })
          .where(inArray(huespedes.id, abiertos.map((l) => l.huespedId)))
      : null
  ])
}
