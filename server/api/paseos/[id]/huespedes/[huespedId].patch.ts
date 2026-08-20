import { and, eq } from 'drizzle-orm'

export default defineEventHandler(async (event) => {
  const paseoId = idDeRuta(event)
  await exigirAccesoAPaseo(event, paseoId)
  const huespedId = idDeRuta(event, 'huespedId')
  const datos = await leerCuerpo(event, huespedActualizar)
  const db = useDb()

  const [antes] = await db
    .select()
    .from(huespedes)
    .where(and(eq(huespedes.id, huespedId), eq(huespedes.paseoId, paseoId)))
    .limit(1)
  if (!antes) noEncontrado('ese huésped')

  // La fecha de pago acompaña al check: sin ella, "pagó" no dice cuándo
  const pagoMarcadoEn =
    datos.pagoRealizado === undefined || datos.pagoRealizado === antes.pagoRealizado
      ? antes.pagoMarcadoEn
      : datos.pagoRealizado
        ? new Date()
        : null

  const [actualizado] = await db
    .update(huespedes)
    .set({ ...datos, pagoMarcadoEn, updatedAt: new Date() })
    .where(eq(huespedes.id, huespedId))
    .returning()

  return actualizado
})
