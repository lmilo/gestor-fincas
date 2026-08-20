import { and, eq } from 'drizzle-orm'

/** Saca a un colaborador. Al creador no se lo puede sacar. */
export default defineEventHandler(async (event) => {
  const paseoId = idDeRuta(event)
  await exigirAccesoAPaseo(event, paseoId)
  const usuarioId = idDeRuta(event, 'usuarioId')
  const db = useDb()

  const [paseo] = await db
    .select({ creadoPor: paseos.creadoPor })
    .from(paseos)
    .where(eq(paseos.id, paseoId))
    .limit(1)

  // Sin esto, dos colaboradores pueden echarse mutuamente y el paseo queda sin
  // nadie que lo administre.
  if (paseo?.creadoPor === usuarioId) {
    throw errorApp(400, 'Al creador del paseo no se lo puede sacar')
  }

  const [borrado] = await db
    .delete(paseoColaboradores)
    .where(
      and(eq(paseoColaboradores.paseoId, paseoId), eq(paseoColaboradores.usuarioId, usuarioId))
    )
    .returning({ id: paseoColaboradores.id })

  if (!borrado) noEncontrado('ese colaborador')
  return { ok: true }
})
