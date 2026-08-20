import { and, eq } from 'drizzle-orm'

export default defineEventHandler(async (event) => {
  const paseoId = idDeRuta(event)
  await exigirAccesoAPaseo(event, paseoId)
  const vehiculoId = idDeRuta(event, 'vehiculoId')

  const [borrado] = await useDb()
    .delete(vehiculos)
    .where(and(eq(vehiculos.id, vehiculoId), eq(vehiculos.paseoId, paseoId)))
    .returning({ id: vehiculos.id })

  if (!borrado) noEncontrado('ese vehículo')
  return { ok: true }
})
