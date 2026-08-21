import { and, eq, inArray, isNull, or } from 'drizzle-orm'
import { z } from 'zod'

const esquema = z.object({
  tipo: z.enum(['mercado', 'licor']),
  /**
   * Que catalogo traer. Sin esto entra todo lo activo, que son sesenta y seis
   * productos y despues hay que quitar cuarenta a mano.
   */
  catalogoId: z.coerce.number().int().positive().optional()
})

/**
 * Mete productos en la lista del paseo: todo el catalogo activo, o solo los de
 * un catalogo tematico.
 *
 * Un catalogo puede mezclar mercado y licor —un asado lleva carne y cerveza— y
 * al aplicarlo desde una pantalla entra solo lo que corresponde a esa pantalla.
 */
export default defineEventHandler(async (event) => {
  const paseoId = idDeRuta(event)
  const { usuario } = await exigirAccesoAPaseo(event, paseoId)
  const { tipo, catalogoId } = await leerCuerpo(event, esquema)
  const db = useDb()

  const condiciones = [eq(productos.tipo, tipo), eq(productos.activo, true)]

  if (catalogoId) {
    // Que el catalogo sea usable por esta persona: de fabrica o suyo
    const [cat] = await db
      .select({ id: catalogos.id })
      .from(catalogos)
      .where(
        and(
          eq(catalogos.id, catalogoId),
          or(isNull(catalogos.creadoPor), eq(catalogos.creadoPor, usuario.id))
        )
      )
      .limit(1)
    if (!cat) noEncontrado('ese catálogo')

    const enCatalogo = await db
      .select({ productoId: catalogoProductos.productoId })
      .from(catalogoProductos)
      .where(eq(catalogoProductos.catalogoId, catalogoId))

    if (!enCatalogo.length) return { agregados: 0 }
    condiciones.push(inArray(productos.id, enCatalogo.map((p) => p.productoId)))
  }

  const catalogo = await db
    .select({ id: productos.id })
    .from(productos)
    .where(and(...condiciones))

  if (!catalogo.length) return { agregados: 0 }

  const insertados = await db
    .insert(paseoItems)
    .values(catalogo.map((p) => ({ paseoId, productoId: p.id })))
    .onConflictDoNothing({ target: [paseoItems.paseoId, paseoItems.productoId] })
    .returning({ id: paseoItems.id })

  return { agregados: insertados.length }
})
