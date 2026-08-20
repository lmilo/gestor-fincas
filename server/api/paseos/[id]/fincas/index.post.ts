import { and, eq } from 'drizzle-orm'

export default defineEventHandler(async (event) => {
  const paseoId = idDeRuta(event)
  await exigirAccesoAPaseo(event, paseoId)
  const datos = await leerCuerpo(event, candidataCrear)
  // Que la finca sea visible para quien la agrega. Sin esto, poner el id de una
  // finca ajena en un paseo propio la volveria legible con su telefono y notas.
  await exigirAccesoAFinca(event, datos.fincaId)
  const db = useDb()

  const [yaEsta] = await db
    .select({ id: paseoFincas.id })
    .from(paseoFincas)
    .where(and(eq(paseoFincas.paseoId, paseoId), eq(paseoFincas.fincaId, datos.fincaId)))
    .limit(1)

  if (yaEsta) {
    throw errorApp(409, 'Esa finca ya está en este paseo')
  }

  const [creada] = await db
    .insert(paseoFincas)
    .values({
      paseoId,
      fincaId: datos.fincaId,
      valorNegociado: datos.valorNegociado ?? null,
      notas: datos.notas ?? null
    })
    .returning()

  return creada
})
