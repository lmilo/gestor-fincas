import { and, eq, sql } from 'drizzle-orm'

/**
 * Autorregistro desde el link publico. Entra siempre como `pendiente`: hasta
 * que un admin confirme, no cuenta para ningun calculo ni ocupa cupo. Es lo que
 * hace que compartir el link por WhatsApp no pueda inflar los numeros.
 */
export default defineEventHandler(async (event) => {
  const token = getRouterParam(event, 'token') ?? ''
  const datos = await leerCuerpo(event, huespedPublico)
  const db = useDb()

  const [paseo] = await db
    .select({ id: paseos.id, estado: paseos.estado })
    .from(paseos)
    .where(eq(paseos.tokenPublico, token))
    .limit(1)
  if (!paseo) noEncontrado('ese paseo')

  if (paseo.estado !== 'planeando' && paseo.estado !== 'confirmado') {
    throw errorApp(409, 'Este paseo ya no está recibiendo gente')
  }

  // Los telefonos se escriben de mil formas; se comparan solo por sus digitos
  const digitos = datos.telefono.replace(/\D/g, '')
  const [repetido] = await db
    .select({ id: huespedes.id })
    .from(huespedes)
    .where(
      and(
        eq(huespedes.paseoId, paseo.id),
        sql`regexp_replace(${huespedes.telefono}, '\\D', '', 'g') = ${digitos}`
      )
    )
    .limit(1)

  if (repetido) {
    throw errorApp(409, 'Ese teléfono ya está anotado en este paseo. Revisa si ya te registraste.')
  }

  await db.insert(huespedes).values({
    ...datos,
    paseoId: paseo.id,
    documento: datos.documento ?? null,
    contactoEmergenciaNombre: datos.contactoEmergenciaNombre ?? null,
    contactoEmergenciaTelefono: datos.contactoEmergenciaTelefono ?? null,
    restriccionDetalle: datos.restriccionDetalle ?? null,
    estado: 'pendiente',
    origenRegistro: 'publico'
  })

  return { ok: true }
})
