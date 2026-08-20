export default defineEventHandler(async (event) => {
  const usuario = await exigirSesion(event)
  const datos = await leerCuerpo(event, paseoCrear)
  const db = useDb()

  // Quien llega el sabado y se va el domingo come dos dias, no uno
  const nochesPaseo = noches(datos.fechaInicio, datos.fechaFin)
  const diasConsumo = datos.diasConsumo ?? Math.max(1, nochesPaseo + 1)

  const creado = primeraFila(
    await db
      .insert(paseos)
      .values({
        nombre: datos.nombre,
        tokenPublico: tokenPublico(),
        fechaInicio: datos.fechaInicio,
        fechaFin: datos.fechaFin,
        diasConsumo,
        notas: datos.notas ?? null,
        creadoPor: usuario.id
      })
      .returning(),
    'el paseo'
  )

  return creado
})
