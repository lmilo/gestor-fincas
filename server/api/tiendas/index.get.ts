import { asc, eq } from 'drizzle-orm'

export default defineEventHandler(async (event) => {
  await exigirSesion(event)
  return useDb().select().from(tiendas).where(eq(tiendas.activa, true)).orderBy(asc(tiendas.orden))
})
