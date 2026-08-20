import { eq, isNull, and } from 'drizzle-orm'
import { z } from 'zod'

export default defineEventHandler(async (event) => {
  await frenarAbuso(event, 'correo')
  const { email } = await leerCuerpo(
    event,
    z.object({ email: z.string().trim().toLowerCase().email() })
  )

  const [usuario] = await useDb()
    .select()
    .from(usuarios)
    .where(and(eq(usuarios.email, email), isNull(usuarios.emailVerificadoEn)))
    .limit(1)

  if (usuario) {
    const token = await crearTokenCuenta(usuario.id, 'verificacion')
    await enviarCorreo({
      para: usuario.email,
      ...correoVerificacion(usuario.nombre, urlPublica(`/verificar/${token}`))
    })
  }

  // Misma respuesta exista o no: si no, esto dice quien esta registrado
  return { ok: true }
})
