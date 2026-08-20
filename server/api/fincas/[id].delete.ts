import { eq } from 'drizzle-orm'

/**
 * Baja logica. Una finca puede estar referenciada por paseos viejos, y borrarla
 * de verdad reescribiria el historial de un paseo ya cerrado.
 */
export default defineEventHandler(async (event) => {
  const id = idDeRuta(event)
  const { esMia } = await exigirAccesoAFinca(event, id)
  // Ver una finca de otro no da derecho a cambiarla
  if (!esMia) throw errorApp(403, 'Esa finca la agregó otra persona')
  const db = useDb()

  const [finca] = await db
    .update(fincas)
    .set({ activa: false, updatedAt: new Date() })
    .where(eq(fincas.id, id))
    .returning({ id: fincas.id })

  if (!finca) noEncontrado('esa finca')
  return { ok: true }
})
