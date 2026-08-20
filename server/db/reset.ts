import { sql } from 'drizzle-orm'
import { closeDb, useDb } from './client'

/**
 * Borra el esquema completo y lo deja vacio. Destructivo a proposito: es el
 * atajo para volver a empezar en desarrollo. Se niega a correr contra una base
 * que no sea local, porque el dia que alguien lo lance sin mirar el .env va a
 * agradecer el freno.
 */
const url = process.env.DATABASE_URL ?? ''
if (!/localhost|127\.0\.0\.1/.test(url)) {
  throw new Error(`db:reset solo corre contra una base local. DATABASE_URL apunta a: ${url}`)
}

const db = useDb()
await db.execute(sql`drop schema public cascade`)
await db.execute(sql`create schema public`)
console.log('Esquema vaciado. Corre `pnpm db:migrate` para reconstruirlo.')
await closeDb()
