import { and, asc, eq, isNull, gt } from 'drizzle-orm'

/** Quién colabora en el paseo y qué invitaciones están en el aire */
export default defineEventHandler(async (event) => {
  const paseoId = idDeRuta(event)
  const { usuario } = await exigirAccesoAPaseo(event, paseoId)
  const db = useDb()

  const [paseo] = await db
    .select({ creadoPor: paseos.creadoPor })
    .from(paseos)
    .where(eq(paseos.id, paseoId))
    .limit(1)

  const [creador] = await db
    .select({ id: usuarios.id, nombre: usuarios.nombre, email: usuarios.email })
    .from(usuarios)
    .where(eq(usuarios.id, paseo!.creadoPor))
    .limit(1)

  const colaboradores = await db
    .select({
      id: usuarios.id,
      nombre: usuarios.nombre,
      email: usuarios.email,
      aceptadoEn: paseoColaboradores.aceptadoEn
    })
    .from(paseoColaboradores)
    .innerJoin(usuarios, eq(usuarios.id, paseoColaboradores.usuarioId))
    .where(eq(paseoColaboradores.paseoId, paseoId))
    .orderBy(asc(usuarios.nombre))

  const pendientes = await db
    .select({
      id: invitaciones.id,
      emailDestino: invitaciones.emailDestino,
      expiraEn: invitaciones.expiraEn,
      createdAt: invitaciones.createdAt
    })
    .from(invitaciones)
    .where(
      and(
        eq(invitaciones.paseoId, paseoId),
        isNull(invitaciones.usadoEn),
        isNull(invitaciones.revocadaEn),
        gt(invitaciones.expiraEn, new Date())
      )
    )
    .orderBy(asc(invitaciones.createdAt))

  return {
    // El creador va aparte: no esta en paseo_colaboradores y no se lo puede sacar
    creador: { ...creador!, esCreador: true as const },
    colaboradores,
    pendientes,
    yo: usuario.id
  }
})
