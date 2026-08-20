import { and, eq } from 'drizzle-orm'

export default defineEventHandler(async (event) => {
  const paseoId = idDeRuta(event)
  await exigirAccesoAPaseo(event, paseoId)
  const itemId = idDeRuta(event, 'itemId')

  const [borrado] = await useDb()
    .delete(paseoItems)
    .where(and(eq(paseoItems.id, itemId), eq(paseoItems.paseoId, paseoId)))
    .returning({ id: paseoItems.id })

  if (!borrado) noEncontrado('ese producto en la lista')
  return { ok: true }
})
