import { eq } from 'drizzle-orm'

export default defineEventHandler(async (event) => {
  const id = idDeRuta(event)
  const { esMia } = await exigirAccesoAFinca(event, id)
  // Ver una finca de otro no da derecho a cambiarla
  if (!esMia) throw errorApp(403, 'Esa finca la agregó otra persona')
  const datos = await leerCuerpo(event, fincaActualizar)
  const db = useDb()

  const [actualizada] = await db
    .update(fincas)
    .set({ ...datos, url: datos.url || null, updatedAt: new Date() })
    .where(eq(fincas.id, id))
    .returning()

  if (!actualizada) noEncontrado('esa finca')
  return actualizada
})
