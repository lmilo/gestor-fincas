import { eq } from 'drizzle-orm'

export default defineEventHandler(async (event) => {
  const id = idDeRuta(event)
  await exigirAccesoAPaseo(event, id)
  const datos = await leerCuerpo(event, paseoActualizar)
  const db = useDb()

  const [antes] = await db.select().from(paseos).where(eq(paseos.id, id)).limit(1)
  if (!antes) noEncontrado('ese paseo')

  // Si se mueven las fechas sin tocar los dias de consumo, el valor viejo deja
  // de tener sentido: se recalcula desde las nuevas noches.
  const cambianFechas = datos.fechaInicio !== undefined || datos.fechaFin !== undefined
  const diasConsumo =
    datos.diasConsumo ??
    (cambianFechas
      ? Math.max(
          1,
          noches(datos.fechaInicio ?? antes.fechaInicio, datos.fechaFin ?? antes.fechaFin) + 1
        )
      : antes.diasConsumo)

  const [actualizado] = await db
    .update(paseos)
    .set({ ...datos, diasConsumo, updatedAt: new Date() })
    .where(eq(paseos.id, id))
    .returning()

  return actualizado
})
