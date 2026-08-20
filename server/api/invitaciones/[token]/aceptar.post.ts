import { and, eq, gt, isNull } from 'drizzle-orm'

/** Acepta la invitación con la sesión actual */
export default defineEventHandler(async (event) => {
  const token = getRouterParam(event, 'token') ?? ''
  const usuario = await exigirSesion(event)
  const db = useDb()

  const [inv] = await db
    .select()
    .from(invitaciones)
    .where(
      and(
        eq(invitaciones.token, token),
        isNull(invitaciones.usadoEn),
        isNull(invitaciones.revocadaEn),
        gt(invitaciones.expiraEn, new Date())
      )
    )
    .limit(1)

  if (!inv) throw errorApp(410, 'Esa invitación ya no sirve. Pídele a quien te invitó que te mande otra.')

  const [paseo] = await db
    .select({ creadoPor: paseos.creadoPor, eliminadoEn: paseos.eliminadoEn })
    .from(paseos)
    .where(eq(paseos.id, inv.paseoId))
    .limit(1)

  if (!paseo || paseo.eliminadoEn) throw errorApp(410, 'Ese paseo ya no existe')
  if (paseo.creadoPor === usuario.id) throw errorApp(400, 'Este paseo ya es tuyo')

  await db.transaction(async (tx) => {
    await tx
      .insert(paseoColaboradores)
      .values({ paseoId: inv.paseoId, usuarioId: usuario.id, invitadoPor: inv.creadoPor })
      // Si ya era colaborador, aceptar de nuevo no debe reventar: solo consume
      // la invitacion y sigue.
      .onConflictDoNothing({ target: [paseoColaboradores.paseoId, paseoColaboradores.usuarioId] })

    await tx
      .update(invitaciones)
      .set({ usadoPor: usuario.id, usadoEn: new Date() })
      .where(eq(invitaciones.id, inv.id))
  })

  return { ok: true, paseoId: inv.paseoId }
})
