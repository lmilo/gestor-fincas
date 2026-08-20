import { and, eq, gt, isNull } from 'drizzle-orm'

/**
 * Vista publica de una invitacion, sin exigir sesion.
 *
 * Devuelve lo justo para decidir si aceptar: quien invita, a que paseo y cuando.
 * Nada de huespedes, cuentas ni notas: quien abre esto todavia no tiene acceso.
 */
export default defineEventHandler(async (event) => {
  const token = getRouterParam(event, 'token') ?? ''
  const db = useDb()

  const [fila] = await db
    .select({
      emailDestino: invitaciones.emailDestino,
      expiraEn: invitaciones.expiraEn,
      usadoEn: invitaciones.usadoEn,
      revocadaEn: invitaciones.revocadaEn,
      paseoNombre: paseos.nombre,
      fechaInicio: paseos.fechaInicio,
      fechaFin: paseos.fechaFin,
      eliminadoEn: paseos.eliminadoEn,
      invitadoPor: usuarios.nombre
    })
    .from(invitaciones)
    .innerJoin(paseos, eq(paseos.id, invitaciones.paseoId))
    .innerJoin(usuarios, eq(usuarios.id, invitaciones.creadoPor))
    .where(eq(invitaciones.token, token))
    .limit(1)

  if (!fila) noEncontrado('esa invitación')

  const ahora = new Date()
  const estado = fila.revocadaEn
    ? 'revocada'
    : fila.usadoEn
      ? 'usada'
      : fila.eliminadoEn
        ? 'paseo_borrado'
        : fila.expiraEn < ahora
          ? 'caducada'
          : 'vigente'

  // Si ya hay sesion, se dice si el correo coincide: aceptar con otra cuenta
  // funciona, pero conviene avisarlo antes de que pase.
  const sesion = await getUserSession(event)
  const usuario = sesion?.user as { id: number; email: string } | undefined

  return {
    estado,
    paseo: fila.paseoNombre,
    fechas: rangoFechas(fila.fechaInicio, fila.fechaFin),
    invitadoPor: fila.invitadoPor,
    emailDestino: fila.emailDestino,
    expiraEn: fila.expiraEn,
    sesion: usuario ? { email: usuario.email, coincide: usuario.email === fila.emailDestino } : null
  }
})
