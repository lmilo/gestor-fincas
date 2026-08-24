export default defineEventHandler(async (event) => {
  await exigirSesion(event)
  const datos = await leerCuerpo(event, productoCrear)
  const db = useDb()

  try {
    return primeraFila(
      await db.insert(productos).values({ ...datos, notas: datos.notas ?? null }).returning(),
      'el producto'
    )
  } catch (e: any) {
    if (esViolacionUnica(e)) {
      throw errorApp(409, 'Ya existe un producto con ese nombre y ese empaque')
    }
    throw e
  }
})
