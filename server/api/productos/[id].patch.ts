import { eq } from 'drizzle-orm'

export default defineEventHandler(async (event) => {
  await exigirSesion(event)
  const id = idDeRuta(event)
  const datos = await leerCuerpo(event, productoActualizar)
  const db = useDb()

  const [actualizado] = await db
    .update(productos)
    .set({ ...datos, updatedAt: new Date() })
    .where(eq(productos.id, id))
    .returning()

  if (!actualizado) noEncontrado('ese producto')
  return actualizado
})
