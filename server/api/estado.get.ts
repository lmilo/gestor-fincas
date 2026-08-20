import { sql } from 'drizzle-orm'

/**
 * Comprobacion de vida del andamiaje: confirma que la app llega a la base y que
 * las migraciones y la semilla corrieron. Se retira cuando exista el tablero.
 */
export default defineEventHandler(async () => {
  try {
    const db = useDb()
    const [tablas] = await db.execute<{ total: number }>(
      sql`select count(*)::int as total from information_schema.tables where table_schema = 'public'`
    )
    const [tiendas] = await db.execute<{ total: number }>(
      sql`select count(*)::int as total from tiendas`
    )
    return { conectada: true, tablas: tablas?.total ?? 0, tiendas: tiendas?.total ?? 0 }
  } catch {
    return { conectada: false, tablas: 0, tiendas: 0 }
  }
})
