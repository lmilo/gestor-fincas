import { and, eq } from 'drizzle-orm'

/** Borrar un abono mal registrado: la plata no entró, así que no debe figurar */
export default defineEventHandler(async (event) => {
  const paseoId = idDeRuta(event)
  await exigirAccesoAPaseo(event, paseoId)
  const abonoId = idDeRuta(event, 'abonoId')
  const db = useDb()

  // El abono tiene que pertenecer a un huésped de este paseo
  const [fila] = await db
    .select({ id: abonos.id, huespedId: abonos.huespedId })
    .from(abonos)
    .innerJoin(huespedes, eq(huespedes.id, abonos.huespedId))
    .where(and(eq(abonos.id, abonoId), eq(huespedes.paseoId, paseoId)))
    .limit(1)
  if (!fila) noEncontrado('ese abono')

  await db.delete(abonos).where(eq(abonos.id, abonoId))

  // Si se borra el abono que cerraba la cuenta, la marca de pago vuelve atras
  await sincronizarPagoPorAbonos(paseoId, fila.huespedId)
  return { ok: true }
})
