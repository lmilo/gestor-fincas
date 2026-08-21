import { and, eq } from 'drizzle-orm'

export default defineEventHandler(async (event) => {
  const paseoId = idDeRuta(event)
  const { usuario } = await exigirAccesoAPaseo(event, paseoId)
  const huespedId = idDeRuta(event, 'huespedId')
  const datos = await leerCuerpo(event, abonoCrear)
  const db = useDb()

  const [h] = await db
    .select({ id: huespedes.id })
    .from(huespedes)
    .where(and(eq(huespedes.id, huespedId), eq(huespedes.paseoId, paseoId)))
    .limit(1)
  if (!h) noEncontrado('ese huésped')

  const abono = primeraFila(
    await db
      .insert(abonos)
      .values({
        huespedId,
        monto: datos.monto,
        fecha: datos.fecha,
        metodo: datos.metodo ?? null,
        notas: datos.notas ?? null,
        registradoPor: usuario.id
      })
      .returning(),
    'el abono'
  )

  await sincronizarPagoPorAbonos(paseoId, huespedId)
  return abono
})
