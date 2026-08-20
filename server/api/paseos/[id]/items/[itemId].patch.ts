import { and, eq } from 'drizzle-orm'

export default defineEventHandler(async (event) => {
  const paseoId = idDeRuta(event)
  await exigirAccesoAPaseo(event, paseoId)
  const itemId = idDeRuta(event, 'itemId')
  const datos = await leerCuerpo(event, itemActualizar)
  const db = useDb()

  const [actualizado] = await db
    .update(paseoItems)
    .set({ ...datos, updatedAt: new Date() })
    .where(and(eq(paseoItems.id, itemId), eq(paseoItems.paseoId, paseoId)))
    .returning()

  if (!actualizado) noEncontrado('ese producto en la lista')
  return actualizado
})
