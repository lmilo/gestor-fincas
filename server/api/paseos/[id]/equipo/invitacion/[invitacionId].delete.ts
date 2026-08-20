import { and, eq, isNull } from 'drizzle-orm'

/** Revoca una invitación que todavía no se ha usado */
export default defineEventHandler(async (event) => {
  const paseoId = idDeRuta(event)
  await exigirAccesoAPaseo(event, paseoId)
  const invitacionId = idDeRuta(event, 'invitacionId')

  const [revocada] = await useDb()
    .update(invitaciones)
    .set({ revocadaEn: new Date() })
    .where(
      and(
        eq(invitaciones.id, invitacionId),
        eq(invitaciones.paseoId, paseoId),
        isNull(invitaciones.usadoEn)
      )
    )
    .returning({ id: invitaciones.id })

  if (!revocada) noEncontrado('esa invitación')
  return { ok: true }
})
