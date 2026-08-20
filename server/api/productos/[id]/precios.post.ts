/**
 * Registra una captura de precio. Nunca actualiza la anterior: cada precio es
 * un hecho fechado, y el historico es lo que permite decir "esto es de hace dos
 * meses" en vez de presentar un numero viejo como si fuera de hoy.
 */
export default defineEventHandler(async (event) => {
  const usuario = await exigirSesion(event)
  const productoId = idDeRuta(event)
  const datos = await leerCuerpo(event, precioCrear)
  const db = useDb()

  return primeraFila(
    await db
      .insert(precios)
      .values({
        productoId,
        tiendaId: datos.tiendaId,
        valor: datos.valor,
        origen: datos.origen,
        urlOrigen: datos.urlOrigen ?? null,
        registradoPor: usuario.id
      })
      .returning(),
    'el precio'
  )
})
