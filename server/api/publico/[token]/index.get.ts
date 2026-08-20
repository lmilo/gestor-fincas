import { and, eq, sql } from 'drizzle-orm'

/**
 * Vista publica del paseo: la que abre quien recibe el link por WhatsApp.
 *
 * Devuelve solo lo necesario para decidir si uno va: cuando, donde, cuanta
 * gente. Nada de datos personales de los demas huespedes, ni notas internas,
 * ni el desglose de plata — quien tiene el link no esta autenticado.
 */
export default defineEventHandler(async (event) => {
  const token = getRouterParam(event, 'token') ?? ''
  const db = useDb()

  const [paseo] = await db.select().from(paseos).where(eq(paseos.tokenPublico, token)).limit(1)
  if (!paseo) noEncontrado('ese paseo')

  const [finca] = await db
    .select({
      nombre: fincas.nombre,
      ubicacion: fincas.ubicacion,
      capacidadPersonas: fincas.capacidadPersonas,
      url: fincas.url
    })
    .from(paseoFincas)
    .innerJoin(fincas, eq(fincas.id, paseoFincas.fincaId))
    .where(and(eq(paseoFincas.paseoId, paseo.id), eq(paseoFincas.estado, 'elegida')))
    .limit(1)

  const [conteo] = await db
    .select({
      confirmados: sql<number>`count(*) filter (where ${huespedes.estado} = 'confirmado')::int`
    })
    .from(huespedes)
    .where(eq(huespedes.paseoId, paseo.id))

  return {
    nombre: paseo.nombre,
    estado: paseo.estado,
    fechaInicio: paseo.fechaInicio,
    fechaFin: paseo.fechaFin,
    noches: noches(paseo.fechaInicio, paseo.fechaFin),
    // Un paseo cancelado o ya finalizado no debe seguir recibiendo gente
    admiteRegistro: paseo.estado === 'planeando' || paseo.estado === 'confirmado',
    finca: finca ?? null,
    confirmados: conteo?.confirmados ?? 0
  }
})
