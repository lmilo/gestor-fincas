import { and, asc, desc, eq, sql } from 'drizzle-orm'

/**
 * Catalogo con el precio vigente de cada producto en cada tienda.
 *
 * El vigente es la captura mas reciente por (producto, tienda): el historico
 * completo vive en `precios` y nunca se sobreescribe, para poder decir siempre
 * de cuando es el dato.
 */
export default defineEventHandler(async (event) => {
  await exigirSesion(event)
  const q = getQuery(event)
  const db = useDb()

  const condiciones = [eq(productos.activo, true)]
  if (q.tipo === 'mercado' || q.tipo === 'licor') {
    condiciones.push(eq(productos.tipo, q.tipo))
  }

  const lista = await db
    .select()
    .from(productos)
    .where(and(...condiciones))
    .orderBy(asc(productos.categoria), asc(productos.nombre))

  const vigentes = await db
    .selectDistinctOn([precios.productoId, precios.tiendaId], {
      productoId: precios.productoId,
      tiendaId: precios.tiendaId,
      valor: precios.valor,
      capturadoEn: precios.capturadoEn,
      origen: precios.origen,
      urlOrigen: precios.urlOrigen,
      registradoPor: precios.registradoPor,
      capturadoPor: usuarios.nombre
    })
    .from(precios)
    .leftJoin(usuarios, eq(usuarios.id, precios.registradoPor))
    .where(eq(precios.ignorado, false))
    .orderBy(precios.productoId, precios.tiendaId, desc(precios.capturadoEn))

  const porProducto = new Map<number, typeof vigentes>()
  for (const p of vigentes) {
    const acc = porProducto.get(p.productoId) ?? []
    acc.push(p)
    porProducto.set(p.productoId, acc)
  }

  return lista.map((p) => ({ ...p, precios: porProducto.get(p.id) ?? [] }))
})
