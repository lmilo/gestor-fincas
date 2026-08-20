import { eq } from 'drizzle-orm'

export default defineEventHandler(async (event) => {
  const id = idDeRuta(event)
  // incluirEliminados: sin esto la guarda responderia 404 al paseo que se
  // quiere sacar justamente de la papelera
  await exigirAccesoAPaseo(event, id, { incluirEliminados: true })

  const [p] = await useDb()
    .update(paseos)
    .set({ eliminadoEn: null, updatedAt: new Date() })
    .where(eq(paseos.id, id))
    .returning({ id: paseos.id })

  if (!p) noEncontrado('ese paseo')
  return { ok: true }
})
