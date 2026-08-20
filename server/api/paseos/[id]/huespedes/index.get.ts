import { asc, eq } from 'drizzle-orm'

export default defineEventHandler(async (event) => {
  const paseoId = idDeRuta(event)
  await exigirAccesoAPaseo(event, paseoId)
  const db = useDb()

  return db
    .select()
    .from(huespedes)
    .where(eq(huespedes.paseoId, paseoId))
    // Los pendientes primero: son los que piden una decision
    .orderBy(asc(huespedes.estado), asc(huespedes.nombreCompleto))
})
