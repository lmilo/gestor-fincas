import { and, desc, eq, isNull, or, sql } from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'

/**
 * Los paseos de este usuario: los que creo y los que le compartieron.
 *
 * El join con colaboradores es doble a proposito. Uno filtra la visibilidad
 * (¿tengo acceso?) y el otro cuenta el equipo (¿cuanta gente colabora?). Usar el
 * mismo join para las dos cosas haria que el conteo solo viera mi propia fila.
 */
export default defineEventHandler(async (event) => {
  const usuario = await exigirSesion(event)
  const db = useDb()

  const acceso = alias(paseoColaboradores, 'acceso')
  const equipo = alias(paseoColaboradores, 'equipo')

  return db
    .select({
      id: paseos.id,
      nombre: paseos.nombre,
      estado: paseos.estado,
      fechaInicio: paseos.fechaInicio,
      fechaFin: paseos.fechaFin,
      esMio: sql<boolean>`${paseos.creadoPor} = ${usuario.id}`,
      confirmados: sql<number>`count(distinct ${huespedes.id}) filter (where ${huespedes.estado} = 'confirmado')::int`,
      pendientes: sql<number>`count(distinct ${huespedes.id}) filter (where ${huespedes.estado} = 'pendiente')::int`,
      colaboradores: sql<number>`count(distinct ${equipo.usuarioId})::int`,
      finca: fincas.nombre
    })
    .from(paseos)
    .leftJoin(
      acceso,
      and(eq(acceso.paseoId, paseos.id), eq(acceso.usuarioId, usuario.id))
    )
    .leftJoin(equipo, eq(equipo.paseoId, paseos.id))
    .leftJoin(huespedes, eq(huespedes.paseoId, paseos.id))
    .leftJoin(
      paseoFincas,
      and(eq(paseoFincas.paseoId, paseos.id), eq(paseoFincas.estado, 'elegida'))
    )
    .leftJoin(fincas, eq(fincas.id, paseoFincas.fincaId))
    .where(
      and(
        isNull(paseos.eliminadoEn),
        or(eq(paseos.creadoPor, usuario.id), eq(acceso.usuarioId, usuario.id))
      )
    )
    .groupBy(paseos.id, fincas.nombre)
    .orderBy(desc(paseos.fechaInicio))
})
