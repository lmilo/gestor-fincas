export default defineEventHandler(async (event) => {
  const usuario = await exigirSesion(event)
  const datos = await leerCuerpo(event, catalogoCrear)
  const db = useDb()

  try {
    return await db.transaction(async (tx) => {
      const creado = primeraFila(
        await tx
          .insert(catalogos)
          .values({
            nombre: datos.nombre,
            descripcion: datos.descripcion ?? null,
            creadoPor: usuario.id
          })
          .returning(),
        'el catálogo'
      )

      if (datos.productoIds.length) {
        await tx
          .insert(catalogoProductos)
          .values(datos.productoIds.map((productoId) => ({ catalogoId: creado.id, productoId })))
          .onConflictDoNothing()
      }

      return { ...creado, productoIds: datos.productoIds }
    })
  } catch (e) {
    if (esViolacionUnica(e)) {
      throw errorApp(409, 'Ya tienes un catálogo con ese nombre')
    }
    throw e
  }
})
