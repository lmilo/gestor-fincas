import { eq } from 'drizzle-orm'
import { z } from 'zod'

const esquema = z.object({
  nombre: z.string().trim().min(2, 'Escribe tu nombre').max(120)
})

export default defineEventHandler(async (event) => {
  const sesion = await exigirSesion(event)
  const datos = await leerCuerpo(event, esquema)

  const [usuario] = await useDb()
    .update(usuarios)
    .set({ nombre: datos.nombre, updatedAt: new Date() })
    .where(eq(usuarios.id, sesion.id))
    .returning({ id: usuarios.id, nombre: usuarios.nombre, email: usuarios.email })

  if (!usuario) noEncontrado('esa cuenta')

  // La sesion lleva el nombre dentro: sin refrescarla, la barra superior sigue
  // mostrando el viejo hasta que la persona vuelva a entrar.
  await setUserSession(event, { user: usuario })
  return usuario
})
