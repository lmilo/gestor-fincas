import bcrypt from 'bcryptjs'
import { eq } from 'drizzle-orm'
import { z } from 'zod'

const esquema = z.object({
  actual: z.string().min(1, 'Escribe tu contraseña actual'),
  nueva: z.string().min(8, 'Al menos 8 caracteres').max(200)
})

/** Cambiar la clave estando dentro: exige la actual, porque una sesion abierta
    en un computador ajeno no debe poder cambiar la clave sin conocerla */
export default defineEventHandler(async (event) => {
  const sesion = await exigirSesion(event)
  const datos = await leerCuerpo(event, esquema)
  const db = useDb()

  const [usuario] = await db.select().from(usuarios).where(eq(usuarios.id, sesion.id)).limit(1)
  if (!usuario) noEncontrado('esa cuenta')

  if (!(await bcrypt.compare(datos.actual, usuario.passwordHash))) {
    throw errorApp(400, 'La contraseña actual no coincide', { campos: [{ campo: 'actual', mensaje: 'No coincide' }] })
  }

  await db
    .update(usuarios)
    .set({ passwordHash: await bcrypt.hash(datos.nueva, 10), updatedAt: new Date() })
    .where(eq(usuarios.id, sesion.id))

  return { ok: true }
})
