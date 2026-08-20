export default defineEventHandler(async (event) => {
  const usuario = await exigirSesion(event)
  const datos = await leerCuerpo(event, fincaCrear)
  const db = useDb()

  const creada = primeraFila(
    await db.insert(fincas).values({
      creadoPor: usuario.id,
      nombre: datos.nombre,
      ubicacion: datos.ubicacion ?? null,
      capacidadPersonas: datos.capacidadPersonas,
      valor: datos.valor,
      modalidadValor: datos.modalidadValor,
      url: datos.url || null,
      telefonoContacto: datos.telefonoContacto ?? null,
      notas: datos.notas ?? null
    }).returning(),
    'la finca'
  )

  return creada
})
