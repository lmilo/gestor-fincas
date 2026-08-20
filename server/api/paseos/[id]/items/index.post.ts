export default defineEventHandler(async (event) => {
  const paseoId = idDeRuta(event)
  await exigirAccesoAPaseo(event, paseoId)
  const datos = await leerCuerpo(event, itemCrear)
  const db = useDb()

  try {
    return primeraFila(
      await db
        .insert(paseoItems)
        .values({
          paseoId,
          productoId: datos.productoId,
          cantidadOverride: datos.cantidadOverride ?? null,
          tiendaElegidaId: datos.tiendaElegidaId ?? null,
          notas: datos.notas ?? null
        })
        .returning(),
      'el producto en la lista'
    )
  } catch (e: any) {
    if (esViolacionUnica(e)) {
      throw errorApp(409, 'Ese producto ya está en la lista')
    }
    throw e
  }
})
