export default defineEventHandler(async (event) => {
  const paseoId = idDeRuta(event)
  await exigirAccesoAPaseo(event, paseoId)
  const datos = await leerCuerpo(event, vehiculoCrear)

  return primeraFila(
    await useDb()
      .insert(vehiculos)
      .values({
        paseoId,
        descripcion: datos.descripcion,
        conductorId: datos.conductorId ?? null,
        cupos: datos.cupos,
        gastoTotal: datos.gastoTotal
      })
      .returning(),
    'el vehículo'
  )
})
