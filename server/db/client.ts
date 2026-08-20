import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import * as schema from './schema'

/**
 * Cliente compartido entre el runtime de Nitro y los scripts de CLI (seed, migrate).
 * Se crea perezosamente para que importar el modulo no abra conexiones en los tests.
 */
let _db: ReturnType<typeof drizzle<typeof schema>> | null = null
let _sql: ReturnType<typeof postgres> | null = null

function connectionString(): string {
  const url = process.env.DATABASE_URL
  if (!url) throw new Error('Falta DATABASE_URL en el entorno')
  return url
}

export function useDb() {
  if (!_db) {
    _sql = postgres(connectionString(), { max: 10 })
    _db = drizzle(_sql, { schema })
  }
  return _db
}

export async function closeDb() {
  await _sql?.end()
  _sql = null
  _db = null
}

export { schema }
