import { eq } from 'drizzle-orm'
import { z } from 'zod'

/** Pide el enlace para poner una clave nueva */
export default defineEventHandler(async (event) => {
  await frenarAbuso(event, 'correo')
  const { email } = await leerCuerpo(
    event,
    z.object({ email: z.string().trim().toLowerCase().email('Correo inválido') })
  )

  const [usuario] = await useDb().select().from(usuarios).where(eq(usuarios.email, email)).limit(1)

  if (usuario?.activo) {
    const token = await crearTokenCuenta(usuario.id, 'reseteo')
    await enviarCorreo({
      para: usuario.email,
      ...correoReseteo(usuario.nombre, urlPublica(`/recuperar/${token}`))
    })
  }

  // Siempre la misma respuesta: confirmar si el correo existe convierte esto en
  // una forma de averiguar quien tiene cuenta.
  return { ok: true }
})
