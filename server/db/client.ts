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

/**
 * Neon ofrece dos cadenas: la directa y una con `-pooler`, que pasa por
 * PgBouncer en modo transaccion. En ese modo los prepared statements de
 * postgres-js fallan, porque la conexion fisica cambia entre el PREPARE y el
 * EXECUTE: el sintoma es un `prepared statement "s1" does not exist` que aparece
 * de forma intermitente y no se reproduce en local.
 *
 * En vez de exigir que quien despliega elija la cadena correcta, se detecta y se
 * apagan los prepared statements solo cuando hace falta.
 */
function usaPooler(url: string): boolean {
  return url.includes('-pooler.')
}

export function useDb() {
  if (!_db) {
    const url = connectionString()
    _sql = postgres(url, {
      max: 10,
      prepare: !usaPooler(url)
    })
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
