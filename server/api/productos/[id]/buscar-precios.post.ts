import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { buscarPrecios } from '../../../utils/precios-tiendas'

/**
 * El termino de busqueda se puede escribir.
 *
 * Por defecto va el nombre del producto, pero ese nombre suele ser generico
 * —«Aguardiente»— y las tiendas devuelven primero cualquier cosa que empiece
 * igual. Escribiendo «antioqueño garrafa» sale de primero lo que se busca.
 */
const esquema = z.object({
  termino: z.string().trim().min(2).max(80).optional()
})

export default defineEventHandler(async (event) => {
  await exigirSesion(event)
  const productoId = idDeRuta(event)
  const { termino } = await leerCuerpo(event, esquema)
  const config = useRuntimeConfig()
  const db = useDb()

  const [producto] = await db
    .select({ nombre: productos.nombre })
    .from(productos)
    .where(eq(productos.id, productoId))
    .limit(1)
  if (!producto) noEncontrado('ese producto')

  const listaTiendas = await db.select().from(tiendas).where(eq(tiendas.activa, true))

  return buscarPrecios(productoId, termino || producto.nombre, listaTiendas, {
    timeoutMs: Number(config.scrapingTimeoutMs) || 8000,
    userAgent:
      config.scrapingUserAgent ||
      'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
  })
})
