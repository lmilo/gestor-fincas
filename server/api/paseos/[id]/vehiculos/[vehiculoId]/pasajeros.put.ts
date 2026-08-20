import { and, eq, inArray } from 'drizzle-orm'

/**
 * Reemplaza la lista completa de ocupantes de un vehiculo.
 *
 * Es un PUT y no un POST por pasajero porque el indice unico sobre `huesped_id`
 * impide que alguien vaya en dos carros: mover a una persona de un carro a otro
 * exige quitarla del primero en la misma transaccion, o la base lo rechaza.
 */
export default defineEventHandler(async (event) => {
  const paseoId = idDeRuta(event)
  await exigirAccesoAPaseo(event, paseoId)
  const vehiculoId = idDeRuta(event, 'vehiculoId')
  const { huespedIds } = await leerCuerpo(event, pasajeros)
  const db = useDb()

  const [vehiculo] = await db
    .select({ id: vehiculos.id, cupos: vehiculos.cupos })
    .from(vehiculos)
    .where(and(eq(vehiculos.id, vehiculoId), eq(vehiculos.paseoId, paseoId)))
    .limit(1)
  if (!vehiculo) noEncontrado('ese vehículo')

  if (huespedIds.length > vehiculo.cupos) {
    throw errorApp(
      400,
      `Ese vehículo tiene ${vehiculo.cupos} cupos y estás montando ${huespedIds.length} personas`
    )
  }

  // Que todos sean de este paseo: sin esto se podria montar en el carro a un
  // huesped de otro paseo pasando su id a mano.
  if (huespedIds.length) {
    const validos = await db
      .select({ id: huespedes.id })
      .from(huespedes)
      .where(and(eq(huespedes.paseoId, paseoId), inArray(huespedes.id, huespedIds)))
    if (validos.length !== huespedIds.length) {
      throw errorApp(400, 'Hay huéspedes que no son de este paseo')
    }
  }

  await db.transaction(async (tx) => {
    // Sacarlos de cualquier otro carro antes de montarlos en este
    if (huespedIds.length) {
      await tx.delete(vehiculoPasajeros).where(inArray(vehiculoPasajeros.huespedId, huespedIds))
    }
    await tx.delete(vehiculoPasajeros).where(eq(vehiculoPasajeros.vehiculoId, vehiculoId))
    if (huespedIds.length) {
      await tx
        .insert(vehiculoPasajeros)
        .values(huespedIds.map((huespedId) => ({ vehiculoId, huespedId })))
    }
  })

  return { ok: true, ocupantes: huespedIds.length }
})
