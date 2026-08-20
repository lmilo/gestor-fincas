import { eq } from 'drizzle-orm'
import { z } from 'zod'

/** Confirma el correo y abre sesion de una vez: pedir la clave otra vez aqui es fricción sin motivo */
export default defineEventHandler(async (event) => {
  const { token } = await leerCuerpo(event, z.object({ token: z.string().min(10) }))

  const valido = await leerTokenCuenta(token, 'verificacion')
  if (!valido) {
    throw errorApp(410, 'Ese enlace ya no sirve. Pide uno nuevo desde la pantalla de entrada.')
  }

  const db = useDb()
  await db
    .update(usuarios)
    .set({ emailVerificadoEn: new Date(), updatedAt: new Date() })
    .where(eq(usuarios.id, valido.usuarioId))
  await consumirTokenCuenta(valido.id)

  await setUserSession(event, {
    user: { id: valido.usuarioId, nombre: valido.nombre, email: valido.email }
  })

  return { ok: true }
})
