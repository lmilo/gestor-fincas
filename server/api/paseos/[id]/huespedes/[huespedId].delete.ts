import { and, eq } from 'drizzle-orm'

export default defineEventHandler(async (event) => {
  const paseoId = idDeRuta(event)
  await exigirAccesoAPaseo(event, paseoId)
  const huespedId = idDeRuta(event, 'huespedId')
  const db = useDb()

  const [borrado] = await db
    .delete(huespedes)
    .where(and(eq(huespedes.id, huespedId), eq(huespedes.paseoId, paseoId)))
    .returning({ id: huespedes.id })

  if (!borrado) noEncontrado('ese huésped')
  return { ok: true }
})
