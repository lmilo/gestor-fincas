import bcrypt from 'bcryptjs'
import { eq } from 'drizzle-orm'
import { z } from 'zod'

const esquema = z.object({
  token: z.string().min(10),
  password: z.string().min(8, 'Al menos 8 caracteres').max(200)
})

export default defineEventHandler(async (event) => {
  const datos = await leerCuerpo(event, esquema)

  const valido = await leerTokenCuenta(datos.token, 'reseteo')
  if (!valido) {
    throw errorApp(410, 'Ese enlace ya no sirve. Pide uno nuevo desde «Olvidé mi contraseña».')
  }

  const db = useDb()
  await db
    .update(usuarios)
    .set({
      passwordHash: await bcrypt.hash(datos.password, 10),
      // Quien llega aqui probo que tiene acceso al correo, asi que de paso
      // queda verificado: pedirle otra vuelta seria absurdo.
      emailVerificadoEn: new Date(),
      updatedAt: new Date()
    })
    .where(eq(usuarios.id, valido.usuarioId))
  await consumirTokenCuenta(valido.id)

  await setUserSession(event, {
    user: { id: valido.usuarioId, nombre: valido.nombre, email: valido.email }
  })

  return { ok: true }
})
