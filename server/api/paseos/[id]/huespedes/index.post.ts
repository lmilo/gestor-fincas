import { eq } from 'drizzle-orm'

/** Alta hecha por un admin: entra confirmada, no pasa por la cola */
export default defineEventHandler(async (event) => {
  const paseoId = idDeRuta(event)
  await exigirAccesoAPaseo(event, paseoId)
  const datos = await leerCuerpo(event, huespedPublico)
  const db = useDb()

  const [paseo] = await db.select({ id: paseos.id }).from(paseos).where(eq(paseos.id, paseoId)).limit(1)
  if (!paseo) noEncontrado('ese paseo')

  return primeraFila(
    await db
      .insert(huespedes)
      .values({
        ...datos,
        paseoId,
        documento: datos.documento ?? null,
        contactoEmergenciaNombre: datos.contactoEmergenciaNombre ?? null,
        contactoEmergenciaTelefono: datos.contactoEmergenciaTelefono ?? null,
        restriccionDetalle: datos.restriccionDetalle ?? null,
        estado: 'confirmado',
        origenRegistro: 'admin'
      })
      .returning(),
    'el huésped'
  )
})
