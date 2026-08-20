import { and, eq } from 'drizzle-orm'
import { z } from 'zod'

/**
 * Mete todo el catalogo activo de un tipo en la lista del paseo. Es el atajo
 * para no agregar sesenta productos de a uno; lo que sobre se quita despues.
 */
export default defineEventHandler(async (event) => {
  const paseoId = idDeRuta(event)
  await exigirAccesoAPaseo(event, paseoId)
  const { tipo } = await leerCuerpo(event, z.object({ tipo: z.enum(['mercado', 'licor']) }))
  const db = useDb()

  const catalogo = await db
    .select({ id: productos.id })
    .from(productos)
    .where(and(eq(productos.tipo, tipo), eq(productos.activo, true)))

  if (!catalogo.length) return { agregados: 0 }

  const insertados = await db
    .insert(paseoItems)
    .values(catalogo.map((p) => ({ paseoId, productoId: p.id })))
    .onConflictDoNothing({ target: [paseoItems.paseoId, paseoItems.productoId] })
    .returning({ id: paseoItems.id })

  return { agregados: insertados.length }
})
