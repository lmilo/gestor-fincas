import { eq } from 'drizzle-orm'

/** Baja logica: el producto puede estar en la lista de compra de un paseo viejo */
export default defineEventHandler(async (event) => {
  await exigirSesion(event)
  const id = idDeRuta(event)
  const db = useDb()

  const [p] = await useDb()
    .update(productos)
    .set({ activo: false, updatedAt: new Date() })
    .where(eq(productos.id, id))
    .returning({ id: productos.id })

  if (!p) noEncontrado('ese producto')
  return { ok: true }
})
