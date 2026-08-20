import bcrypt from 'bcryptjs'
import { eq } from 'drizzle-orm'
import { z } from 'zod'

const esquema = z.object({
  email: z.string().trim().toLowerCase().email('Correo inválido'),
  password: z.string().min(1, 'Escribe tu contraseña')
})

export default defineEventHandler(async (event) => {
  await frenarAbuso(event, 'login')
  const datos = await leerCuerpo(event, esquema)
  const db = useDb()

  const [usuario] = await db.select().from(usuarios).where(eq(usuarios.email, datos.email)).limit(1)

  // Un mensaje unico para correo inexistente y clave incorrecta: distinguirlos
  // le confirma a cualquiera que un correo esta registrado.
  const generico = () => errorApp(401, 'Correo o contraseña incorrectos')

  if (!usuario || !usuario.activo) throw generico()
  if (!(await bcrypt.compare(datos.password, usuario.passwordHash))) throw generico()

  // Sin verificar no hay sesion. Se responde con un codigo propio para que la
  // pantalla pueda ofrecer el boton de reenviar en lugar de un error a secas.
  if (!usuario.emailVerificadoEn) {
    throw errorApp(403, 'Todavía no has confirmado tu correo. Revisa tu bandeja.', {
      faltaVerificar: true,
      email: usuario.email
    })
  }

  olvidarIntentos(event, 'login')
  await setUserSession(event, {
    user: { id: usuario.id, nombre: usuario.nombre, email: usuario.email }
  })

  return { ok: true }
})
