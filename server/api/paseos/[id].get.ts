import { and, eq, sql } from 'drizzle-orm'

export default defineEventHandler(async (event) => {
  const id = idDeRuta(event)
  await exigirAccesoAPaseo(event, id)
  const db = useDb()

  const [paseo] = await db.select().from(paseos).where(eq(paseos.id, id)).limit(1)
  if (!paseo) noEncontrado('ese paseo')

  const [elegida] = await db
    .select({
      candidataId: paseoFincas.id,
      fincaId: fincas.id,
      nombre: fincas.nombre,
      ubicacion: fincas.ubicacion,
      capacidadPersonas: fincas.capacidadPersonas,
      valor: fincas.valor,
      modalidadValor: fincas.modalidadValor,
      url: fincas.url,
      valorNegociado: paseoFincas.valorNegociado,
      estado: paseoFincas.estado
    })
    .from(paseoFincas)
    .innerJoin(fincas, eq(fincas.id, paseoFincas.fincaId))
    .where(and(eq(paseoFincas.paseoId, id), eq(paseoFincas.estado, 'elegida')))
    .limit(1)

  const [conteo] = await db
    .select({
      confirmados: sql<number>`count(*) filter (where ${huespedes.estado} = 'confirmado')::int`,
      pendientes: sql<number>`count(*) filter (where ${huespedes.estado} = 'pendiente')::int`,
      bebedores: sql<number>`count(*) filter (where ${huespedes.estado} = 'confirmado' and ${huespedes.tomaLicor})::int`,
      pagados: sql<number>`count(*) filter (where ${huespedes.estado} = 'confirmado' and ${huespedes.pagoRealizado})::int`
    })
    .from(huespedes)
    .where(eq(huespedes.paseoId, id))

  return {
    ...paseo,
    noches: noches(paseo.fechaInicio, paseo.fechaFin),
    fincaElegida: elegida ?? null,
    conteo: conteo ?? { confirmados: 0, pendientes: 0, bebedores: 0, pagados: 0 }
  }
})
