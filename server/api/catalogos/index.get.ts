import { asc, count, eq, isNull, or, sql } from 'drizzle-orm'

/**
 * Los catalogos que este usuario puede usar: los de fabrica y los suyos.
 *
 * Los de fabrica tienen `creadoPor` nulo y los ve todo el mundo; sirven para
 * arrancar sin tener que armar nada. Los propios son una curaduria personal y no
 * tienen por que ser publicos, igual que las fincas.
 */
export default defineEventHandler(async (event) => {
  const usuario = await exigirSesion(event)
  const db = useDb()

  const visibles = or(isNull(catalogos.creadoPor), eq(catalogos.creadoPor, usuario.id))

  // El conteo va por JOIN y no por subconsulta correlacionada: Drizzle renderiza
  // las columnas sin prefijo de tabla dentro de un `sql` anidado y termina
  // comparando catalogo_id contra su propio id.
  const lista = await db
    .select({
      id: catalogos.id,
      nombre: catalogos.nombre,
      descripcion: catalogos.descripcion,
      creadoPor: catalogos.creadoPor,
      esMio: sql<boolean>`${catalogos.creadoPor} = ${usuario.id}`,
      deFabrica: sql<boolean>`${catalogos.creadoPor} is null`,
      productos: count(catalogoProductos.productoId)
    })
    .from(catalogos)
    .leftJoin(catalogoProductos, eq(catalogoProductos.catalogoId, catalogos.id))
    .where(visibles)
    .groupBy(catalogos.id)
    .orderBy(asc(catalogos.creadoPor), asc(catalogos.nombre))

  // Que productos lleva cada uno, en una sola consulta
  const pertenencias = await db
    .select({ catalogoId: catalogoProductos.catalogoId, productoId: catalogoProductos.productoId })
    .from(catalogoProductos)
    .innerJoin(catalogos, eq(catalogos.id, catalogoProductos.catalogoId))
    .where(visibles)

  return lista.map((c) => ({
    ...c,
    productoIds: pertenencias.filter((p) => p.catalogoId === c.id).map((p) => p.productoId)
  }))
})
