import { and, eq } from 'drizzle-orm'

export default defineEventHandler(async (event) => {
  const usuario = await exigirSesion(event)
  const id = idDeRuta(event)

  const [borrado] = await useDb()
    .delete(catalogos)
    .where(and(eq(catalogos.id, id), eq(catalogos.creadoPor, usuario.id)))
    .returning({ id: catalogos.id })

  if (!borrado) {
    throw errorApp(404, 'No existe ese catálogo, o es uno de fábrica y no se puede borrar')
  }
  return { ok: true }
})
