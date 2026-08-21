import { and, asc, count, eq } from 'drizzle-orm'

export default defineEventHandler(async (event) => {
  const paseoId = idDeRuta(event)
  await exigirAccesoAPaseo(event, paseoId)
  const db = useDb()

  const [paseo] = await db.select().from(paseos).where(eq(paseos.id, paseoId)).limit(1)
  if (!paseo) noEncontrado('ese paseo')

  const filas = await db
    .select({
      id: paseoFincas.id,
      estado: paseoFincas.estado,
      valorNegociado: paseoFincas.valorNegociado,
      notas: paseoFincas.notas,
      fincaId: fincas.id,
      nombre: fincas.nombre,
      ubicacion: fincas.ubicacion,
      capacidadPersonas: fincas.capacidadPersonas,
      valor: fincas.valor,
      modalidadValor: fincas.modalidadValor,
      url: fincas.url,
      telefonoContacto: fincas.telefonoContacto
    })
    .from(paseoFincas)
    .innerJoin(fincas, eq(fincas.id, paseoFincas.fincaId))
    .where(eq(paseoFincas.paseoId, paseoId))
    .orderBy(asc(fincas.nombre))

  const nochesPaseo = noches(paseo.fechaInicio, paseo.fechaFin)

  // Cuanta gente va de verdad. El valor entre la capacidad dice si la finca es
  // cara o barata; el valor entre los confirmados dice lo que le toca poner a
  // cada uno, que es la cifra con la que se decide.
  const [{ confirmados = 0 } = {}] = await db
    .select({ confirmados: count(huespedes.id) })
    .from(huespedes)
    .where(and(eq(huespedes.paseoId, paseoId), eq(huespedes.estado, 'confirmado')))

  return filas.map((f) => {
    const base = f.valorNegociado ?? f.valor
    // Se normaliza a total para poder comparar peras con peras: una finca
    // cotizada por noche y otra por el paseo completo no son comparables tal cual.
    const valorTotal = f.modalidadValor === 'por_noche' ? base * Math.max(1, nochesPaseo) : base
    return {
      ...f,
      valorTotal,
      valorPorPersona: f.capacidadPersonas > 0 ? Math.round(valorTotal / f.capacidadPersonas) : null,
      /** Entre los confirmados, no entre el cupo: lo que cada uno pondria hoy */
      valorPorConfirmado: confirmados > 0 ? Math.round(valorTotal / confirmados) : null,
      confirmados
    }
  })
})
