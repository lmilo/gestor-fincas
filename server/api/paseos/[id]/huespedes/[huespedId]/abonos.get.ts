import { and, desc, eq } from 'drizzle-orm'

export default defineEventHandler(async (event) => {
  const paseoId = idDeRuta(event)
  await exigirAccesoAPaseo(event, paseoId)
  const huespedId = idDeRuta(event, 'huespedId')
  const db = useDb()

  // Que el huésped sea de este paseo: sin esto se leerían los abonos de
  // cualquiera pasando su id a mano
  const [h] = await db
    .select({ id: huespedes.id })
    .from(huespedes)
    .where(and(eq(huespedes.id, huespedId), eq(huespedes.paseoId, paseoId)))
    .limit(1)
  if (!h) noEncontrado('ese huésped')

  return db
    .select({
      id: abonos.id,
      monto: abonos.monto,
      fecha: abonos.fecha,
      metodo: abonos.metodo,
      notas: abonos.notas,
      registradoPor: usuarios.nombre,
      createdAt: abonos.createdAt
    })
    .from(abonos)
    .leftJoin(usuarios, eq(usuarios.id, abonos.registradoPor))
    .where(eq(abonos.huespedId, huespedId))
    .orderBy(desc(abonos.fecha), desc(abonos.id))
})
