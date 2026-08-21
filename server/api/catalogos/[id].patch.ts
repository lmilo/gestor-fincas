import { and, eq } from 'drizzle-orm'

export default defineEventHandler(async (event) => {
  const usuario = await exigirSesion(event)
  const id = idDeRuta(event)
  const datos = await leerCuerpo(event, catalogoActualizar)
  const db = useDb()

  // Los de fábrica no se editan: son el punto de partida de todo el mundo, y
  // si alguien los cambia se los cambia a los demás.
  const [propio] = await db
    .select({ id: catalogos.id })
    .from(catalogos)
    .where(and(eq(catalogos.id, id), eq(catalogos.creadoPor, usuario.id)))
    .limit(1)
  if (!propio) {
    throw errorApp(404, 'No existe ese catálogo, o es uno de fábrica y no se puede cambiar')
  }

  return db.transaction(async (tx) => {
    const { productoIds, ...campos } = datos
    if (Object.keys(campos).length) {
      await tx
        .update(catalogos)
        .set({ ...campos, updatedAt: new Date() })
        .where(eq(catalogos.id, id))
    }

    // La lista se reemplaza completa: mandar solo lo que entra obligaría a
    // llevar la cuenta de lo que sale, y la interfaz ya sabe el estado final.
    if (productoIds) {
      await tx.delete(catalogoProductos).where(eq(catalogoProductos.catalogoId, id))
      if (productoIds.length) {
        await tx
          .insert(catalogoProductos)
          .values(productoIds.map((productoId) => ({ catalogoId: id, productoId })))
      }
    }

    return { ok: true }
  })
})
