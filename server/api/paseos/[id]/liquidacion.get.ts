import { and, eq } from 'drizzle-orm'
import { liquidar } from '../../../utils/calculo'

/**
 * Cuanto le toca a cada uno, ahora mismo.
 *
 * Nada de esto se guarda: se recalcula en cada consulta desde los huespedes
 * confirmados, la finca elegida y las listas de compra. Es lo que hace que la
 * cifra se mueva sola cuando alguien se registra.
 */
export default defineEventHandler(async (event) => {
  const paseoId = idDeRuta(event)
  await exigirAccesoAPaseo(event, paseoId)
  const db = useDb()

  const [paseo, gente, vehiculosPaseo, mercado, licor] = await Promise.all([
    cargarPaseo(paseoId),
    cargarGente(paseoId),
    cargarVehiculos(paseoId),
    armarLista(paseoId, 'mercado'),
    armarLista(paseoId, 'licor')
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
    vehiculos: vehiculosPaseo
  })

  return {
    ...liquidacion,
    finca: elegida ? { nombre: elegida.nombre, costo: costoFinca } : null,
    // Lo que no tiene precio no suma, y callarlo haria pasar una cuota
    // incompleta por definitiva.
    avisos: {
      sinFinca: !elegida,
      mercadoSinPrecio: mercado.itemsSinNingunPrecio,
      licorSinPrecio: licor.itemsSinNingunPrecio
    }
  }
})
