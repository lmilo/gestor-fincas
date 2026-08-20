import { eq } from 'drizzle-orm'

export default defineEventHandler(async (event) => {
  const sesion = await exigirSesion(event)
  const [usuario] = await useDb()
    .select({
      id: usuarios.id,
      nombre: usuarios.nombre,
      email: usuarios.email,
      emailVerificadoEn: usuarios.emailVerificadoEn,
      createdAt: usuarios.createdAt
    })
    .from(usuarios)
    .where(eq(usuarios.id, sesion.id))
    .limit(1)

  if (!usuario) noEncontrado('esa cuenta')
  return usuario
})
