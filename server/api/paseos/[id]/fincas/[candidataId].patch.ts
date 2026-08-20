import { and, eq, ne } from 'drizzle-orm'

export default defineEventHandler(async (event) => {
  const paseoId = idDeRuta(event)
  await exigirAccesoAPaseo(event, paseoId)
  const candidataId = idDeRuta(event, 'candidataId')
  const datos = await leerCuerpo(event, candidataActualizar)
  const db = useDb()

  return db.transaction(async (tx) => {
    // Elegir una finca desbanca a la anterior. El indice unico parcial de la
    // base impide que queden dos elegidas; esto evita que el usuario tenga que
    // desmarcar a mano para poder cambiar de opinion.
    if (datos.estado === 'elegida') {
      await tx
        .update(paseoFincas)
        .set({ estado: 'candidata', updatedAt: new Date() })
        .where(
          and(
            eq(paseoFincas.paseoId, paseoId),
            eq(paseoFincas.estado, 'elegida'),
            ne(paseoFincas.id, candidataId)
          )
        )
    }

    const [actualizada] = await tx
      .update(paseoFincas)
      .set({ ...datos, updatedAt: new Date() })
      .where(and(eq(paseoFincas.id, candidataId), eq(paseoFincas.paseoId, paseoId)))
      .returning()

    if (!actualizada) noEncontrado('esa candidata')
    return actualizada
  })
})
