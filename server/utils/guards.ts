import type { H3Event } from 'h3'
import type { ZodType } from 'zod'

export interface SesionUsuario {
  id: number
  nombre: string
  email: string
}

/** Hay sesion o no la hay. Es el piso: casi todo pide ademas acceso al recurso. */
export async function exigirSesion(event: H3Event): Promise<SesionUsuario> {
  const { user } = await requireUserSession(event)
  return user as unknown as SesionUsuario
}

/** Valida el cuerpo con Zod y devuelve un 400 legible cuando no cuadra */
export async function leerCuerpo<T>(event: H3Event, esquema: ZodType<T>): Promise<T> {
  const crudo = await readBody(event)
  const r = esquema.safeParse(crudo)
  if (!r.success) {
    throw errorApp(400, 'Revisa los datos del formulario', {
      campos: r.error.issues.map((i) => ({
        campo: i.path.join('.'),
        mensaje: i.message
      }))
    })
  }
  return r.data
}

/** Parametro de ruta numerico, o 400 */
export function idDeRuta(event: H3Event, nombre = 'id'): number {
  const crudo = getRouterParam(event, nombre)
  const id = Number(crudo)
  if (!Number.isInteger(id) || id <= 0) {
    throw errorApp(400, `Identificador inválido: ${crudo}`)
  }
  return id
}

export function noEncontrado(que: string): never {
  throw errorApp(404, `No existe ${que}`)
}
