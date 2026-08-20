import { eq } from 'drizzle-orm'

/**
 * Borrado suave. Cualquier colaborador puede borrar un paseo, asi que un clic
 * accidental no puede llevarse los huespedes, el mercado y las cuentas de forma
 * definitiva: el paseo se marca y queda restaurable desde la papelera.
 */
export default defineEventHandler(async (event) => {
  const id = idDeRuta(event)
  await exigirAccesoAPaseo(event, id)

  const [borrado] = await useDb()
    .update(paseos)
    .set({ eliminadoEn: new Date(), updatedAt: new Date() })
    .where(eq(paseos.id, id))
    .returning({ id: paseos.id })

  if (!borrado) noEncontrado('ese paseo')
  return { ok: true }
})
