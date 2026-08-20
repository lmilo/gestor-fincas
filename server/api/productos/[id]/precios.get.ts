import { desc, eq } from 'drizzle-orm'

/** Historico completo de un producto, el mas reciente primero */
export default defineEventHandler(async (event) => {
  await exigirSesion(event)
  const productoId = idDeRuta(event)

  return useDb()
    .select({
      id: precios.id,
      valor: precios.valor,
      capturadoEn: precios.capturadoEn,
      origen: precios.origen,
      urlOrigen: precios.urlOrigen,
      ignorado: precios.ignorado,
      tienda: tiendas.nombre,
      tiendaId: tiendas.id,
      capturadoPor: usuarios.nombre
    })
    .from(precios)
    .innerJoin(tiendas, eq(tiendas.id, precios.tiendaId))
    .leftJoin(usuarios, eq(usuarios.id, precios.registradoPor))
    .where(eq(precios.productoId, productoId))
    .orderBy(desc(precios.capturadoEn))
    .limit(100)
})
