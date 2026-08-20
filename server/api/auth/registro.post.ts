import bcrypt from 'bcryptjs'
import { eq } from 'drizzle-orm'
import { z } from 'zod'

const esquema = z.object({
  nombre: z.string().trim().min(2, 'Escribe tu nombre').max(120),
  email: z.string().trim().toLowerCase().email('Correo inválido').max(160),
  password: z.string().min(8, 'Al menos 8 caracteres').max(200)
})

/**
 * Registro abierto: cualquiera crea cuenta.
 *
 * Lo que protege los datos no es esta puerta, es la guarda de cada paseo. Aqui
 * lo unico que se cuida es que el correo sea real, porque sin eso la tabla de
 * usuarios se llena de direcciones inventadas y no hay forma de recuperar una
 * clave.
 */
export default defineEventHandler(async (event) => {
  await frenarAbuso(event, 'registro')
  const datos = await leerCuerpo(event, esquema)
  const db = useDb()

  const [existente] = await db
    .select({ id: usuarios.id, verificado: usuarios.emailVerificadoEn })
    .from(usuarios)
    .where(eq(usuarios.email, datos.email))
    .limit(1)

  // Si el correo ya existe se responde igual que si no, y se manda un aviso a
  // ese correo. Decir "ese correo ya esta registrado" convierte el formulario
  // en una forma de averiguar quien tiene cuenta aqui.
  if (existente) {
    if (!existente.verificado) {
      const token = await crearTokenCuenta(existente.id, 'verificacion')
      const [u] = await db.select().from(usuarios).where(eq(usuarios.id, existente.id)).limit(1)
      if (u) {
        await enviarCorreo({
          para: u.email,
          ...correoVerificacion(u.nombre, urlPublica(`/verificar/${token}`))
        })
      }
    }
    return { ok: true }
  }

  const passwordHash = await bcrypt.hash(datos.password, 10)
  const usuario = primeraFila(
    await db
      .insert(usuarios)
      .values({ nombre: datos.nombre, email: datos.email, passwordHash })
      .returning(),
    'la cuenta'
  )

  const token = await crearTokenCuenta(usuario.id, 'verificacion')
  await enviarCorreo({
    para: usuario.email,
    ...correoVerificacion(usuario.nombre, urlPublica(`/verificar/${token}`))
  })

  return { ok: true }
})
