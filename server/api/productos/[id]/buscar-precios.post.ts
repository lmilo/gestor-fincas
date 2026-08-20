import { eq } from 'drizzle-orm'
import { buscarPrecios } from '../../../utils/precios-tiendas'

export default defineEventHandler(async (event) => {
  await exigirSesion(event)
  const productoId = idDeRuta(event)
  const config = useRuntimeConfig()
  const db = useDb()

  const [producto] = await db
    .select({ nombre: productos.nombre })
    .from(productos)
    .where(eq(productos.id, productoId))
    .limit(1)
  if (!producto) noEncontrado('ese producto')

  const listaTiendas = await db.select().from(tiendas).where(eq(tiendas.activa, true))

  return buscarPrecios(productoId, producto.nombre, listaTiendas, {
    timeoutMs: Number(config.scrapingTimeoutMs) || 8000,
    userAgent:
      config.scrapingUserAgent ||
      'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
  })
})
