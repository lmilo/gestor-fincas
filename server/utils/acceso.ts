import type { H3Event } from 'h3'
import { and, eq, isNull, or } from 'drizzle-orm'

/**
 * Quien puede tocar un paseo.
 *
 * Antes de esto habia 22 endpoints que recibian un `paseoId` y ninguno miraba de
 * quien era el paseo: `creado_por` se escribia al crear y no se volvia a leer.
 * Con tres cuentas de confianza era irrelevante. Con registro abierto es la
 * unica cosa que separa los datos de un grupo de los de cualquier desconocido
 * que cambie el numero en la URL.
 *
 * Devuelve 404 y no 403 a proposito: un 403 confirma que ese paseo existe, y esa
 * confirmacion ya es informacion que no le debemos a un extrano.
 */
export interface AccesoPaseo {
  usuario: SesionUsuario
  paseoId: number
  /** Solo para la salvaguarda de no poder sacar al creador de su propio paseo */
  esCreador: boolean
}

export async function exigirAccesoAPaseo(
  event: H3Event,
  paseoId: number,
  opciones: { incluirEliminados?: boolean } = {}
): Promise<AccesoPaseo> {
  const usuario = await exigirSesion(event)
  const db = useDb()

  const [fila] = await db
    .select({ creadoPor: paseos.creadoPor, eliminadoEn: paseos.eliminadoEn })
    .from(paseos)
    .leftJoin(
      paseoColaboradores,
      and(
        eq(paseoColaboradores.paseoId, paseos.id),
        eq(paseoColaboradores.usuarioId, usuario.id)
      )
    )
    .where(
      and(
        eq(paseos.id, paseoId),
        // Creador o colaborador. Cualquier otro no distingue "no existe" de
        // "no es tuyo", que es exactamente lo que se busca.
        or(eq(paseos.creadoPor, usuario.id), eq(paseoColaboradores.usuarioId, usuario.id))
      )
    )
    .limit(1)

  if (!fila) noEncontrado('ese paseo')
  if (fila.eliminadoEn && !opciones.incluirEliminados) noEncontrado('ese paseo')

  return { usuario, paseoId, esCreador: fila.creadoPor === usuario.id }
}

/** Condicion reutilizable: los paseos que este usuario puede ver */
export function paseosVisiblesPara(usuarioId: number) {
  return or(eq(paseos.creadoPor, usuarioId), eq(paseoColaboradores.usuarioId, usuarioId))
}

/** Los paseos vivos, sin los que estan en la papelera */
export const paseoNoEliminado = isNull(paseos.eliminadoEn)
