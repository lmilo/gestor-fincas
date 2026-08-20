import { sql } from 'drizzle-orm'

/**
 * Chequeo de vida para el health check del proveedor.
 *
 * Toca la base a proposito: un proceso que responde pero no llega a Postgres
 * esta caido para lo que importa, y un health check que solo devuelve 200 lo
 * daria por bueno.
 */
export default defineEventHandler(async (event) => {
  try {
    await useDb().execute(sql`select 1`)
    return { ok: true, base: 'arriba' }
  } catch {
    setResponseStatus(event, 503)
    return { ok: false, base: 'no responde' }
  }
})
