import { and, desc, eq, isNotNull, or } from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'

/** Paseos borrados que este usuario puede restaurar */
export default defineEventHandler(async (event) => {
  const usuario = await exigirSesion(event)
  const db = useDb()
  const acceso = alias(paseoColaboradores, 'acceso')

  return db
    .select({
      id: paseos.id,
      nombre: paseos.nombre,
      fechaInicio: paseos.fechaInicio,
      fechaFin: paseos.fechaFin,
      eliminadoEn: paseos.eliminadoEn
    })
    .from(paseos)
    .leftJoin(acceso, and(eq(acceso.paseoId, paseos.id), eq(acceso.usuarioId, usuario.id)))
    .where(
      and(
        isNotNull(paseos.eliminadoEn),
        or(eq(paseos.creadoPor, usuario.id), eq(acceso.usuarioId, usuario.id))
      )
    )
    .orderBy(desc(paseos.eliminadoEn))
})
