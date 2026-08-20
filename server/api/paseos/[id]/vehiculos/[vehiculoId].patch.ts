import { and, eq } from 'drizzle-orm'

export default defineEventHandler(async (event) => {
  const paseoId = idDeRuta(event)
  await exigirAccesoAPaseo(event, paseoId)
  const vehiculoId = idDeRuta(event, 'vehiculoId')
  const datos = await leerCuerpo(event, vehiculoActualizar)

  const [actualizado] = await useDb()
    .update(vehiculos)
    .set({ ...datos, updatedAt: new Date() })
    .where(and(eq(vehiculos.id, vehiculoId), eq(vehiculos.paseoId, paseoId)))
    .returning()

  if (!actualizado) noEncontrado('ese vehículo')
  return actualizado
})
