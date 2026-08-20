import { and, eq, isNull } from 'drizzle-orm'
import { z } from 'zod'

const esquema = z.object({
  email: z.string().trim().toLowerCase().email('Correo inválido').max(160)
})

const DIAS_VIGENCIA = 7

/**
 * Invita a alguien a colaborar. Cualquier colaborador puede invitar: se decidio
 * que el equipo sea de iguales.
 */
export default defineEventHandler(async (event) => {
  const paseoId = idDeRuta(event)
  const { usuario } = await exigirAccesoAPaseo(event, paseoId)
  await frenarAbuso(event, 'correo')
  const { email } = await leerCuerpo(event, esquema)
  const db = useDb()

  const [paseo] = await db.select().from(paseos).where(eq(paseos.id, paseoId)).limit(1)
  if (!paseo) noEncontrado('ese paseo')

  if (email === usuario.email) {
    throw errorApp(400, 'Ese es tu propio correo')
  }

  // Si ya tiene acceso, invitarlo otra vez no aporta nada y confunde
  const [yaEsta] = await db
    .select({ id: usuarios.id })
    .from(usuarios)
    .leftJoin(
      paseoColaboradores,
      and(
        eq(paseoColaboradores.usuarioId, usuarios.id),
        eq(paseoColaboradores.paseoId, paseoId)
      )
    )
    .where(eq(usuarios.email, email))
    .limit(1)

  if (yaEsta) {
    const [esColaborador] = await db
      .select({ id: paseoColaboradores.id })
      .from(paseoColaboradores)
      .where(
        and(eq(paseoColaboradores.paseoId, paseoId), eq(paseoColaboradores.usuarioId, yaEsta.id))
      )
      .limit(1)
    if (esColaborador || paseo.creadoPor === yaEsta.id) {
      throw errorApp(409, 'Esa persona ya colabora en este paseo')
    }
  }

  // Una sola invitacion viva por paseo y correo. La anterior se revoca en vez de
  // fallar: quien reinvita quiere un enlace nuevo, no un error.
  await db
    .update(invitaciones)
    .set({ revocadaEn: new Date() })
    .where(
      and(
        eq(invitaciones.paseoId, paseoId),
        eq(invitaciones.emailDestino, email),
        isNull(invitaciones.usadoEn),
        isNull(invitaciones.revocadaEn)
      )
    )

  const token = tokenAleatorio()
  const invitacion = primeraFila(
    await db
      .insert(invitaciones)
      .values({
        token,
        paseoId,
        emailDestino: email,
        creadoPor: usuario.id,
        expiraEn: new Date(Date.now() + DIAS_VIGENCIA * 86_400_000)
      })
      .returning(),
    'la invitación'
  )

  const enviado = await enviarCorreo({
    para: email,
    ...correoInvitacion({
      invitadoPor: usuario.nombre,
      paseo: paseo.nombre,
      fechas: rangoFechas(paseo.fechaInicio, paseo.fechaFin),
      url: urlPublica(`/invitacion/${token}`)
    })
  })

  return {
    id: invitacion.id,
    email,
    expiraEn: invitacion.expiraEn,
    correoEnviado: enviado,
    // Se devuelve el enlace para poder copiarlo: si el correo no sale, la
    // invitacion no queda inservible, se manda por WhatsApp y listo.
    enlace: urlPublica(`/invitacion/${token}`)
  }
})
