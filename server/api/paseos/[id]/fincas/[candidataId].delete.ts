import { and, eq } from 'drizzle-orm'

export default defineEventHandler(async (event) => {
  const paseoId = idDeRuta(event)
  await exigirAccesoAPaseo(event, paseoId)
  const candidataId = idDeRuta(event, 'candidataId')
  const db = useDb()

  const [borrada] = await db
    .delete(paseoFincas)
    .where(and(eq(paseoFincas.id, candidataId), eq(paseoFincas.paseoId, paseoId)))
    .returning({ id: paseoFincas.id })

  if (!borrada) noEncontrado('esa candidata')
  return { ok: true }
})
