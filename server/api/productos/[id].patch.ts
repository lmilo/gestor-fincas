import { eq } from 'drizzle-orm'

export default defineEventHandler(async (event) => {
  await exigirSesion(event)
  const id = idDeRuta(event)
  const datos = await leerCuerpo(event, productoActualizar)
  const db = useDb()

  try {
    const [actualizado] = await db
      .update(productos)
      .set({ ...datos, updatedAt: new Date() })
      .where(eq(productos.id, id))
      .returning()

    if (!actualizado) noEncontrado('ese producto')
    return actualizado
  } catch (e: any) {
    // Renombrar un producto encima de otro con el mismo empaque choca contra el
    // unico. Sin esto salia un 500 sin explicacion.
    if (esViolacionUnica(e)) {
      throw errorApp(409, 'Ya existe otro producto con ese nombre y ese empaque')
    }
    throw e
  }
})
