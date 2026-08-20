import type { H3Event } from 'h3'
import { and, eq, exists, isNull, or, sql } from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'

/**
 * Que este usuario pueda ver esta finca.
 *
 * Misma regla que el listado: la agrego el, o esta en un paseo al que tiene
 * acceso. Sin esto, agregar una finca ajena a un paseo propio seria una puerta
 * de atras para leerle el telefono y las notas.
 */
export async function exigirAccesoAFinca(
  event: H3Event,
  fincaId: number
): Promise<{ usuario: SesionUsuario; esMia: boolean }> {
  const usuario = await exigirSesion(event)
  const db = useDb()
  const colab = alias(paseoColaboradores, 'colab')

  const enMisPaseos = db
    .select({ uno: sql`1` })
    .from(paseoFincas)
    .innerJoin(paseos, eq(paseos.id, paseoFincas.paseoId))
    .leftJoin(colab, and(eq(colab.paseoId, paseos.id), eq(colab.usuarioId, usuario.id)))
    .where(
      and(
        eq(paseoFincas.fincaId, fincas.id),
        isNull(paseos.eliminadoEn),
        or(eq(paseos.creadoPor, usuario.id), eq(colab.usuarioId, usuario.id))
      )
    )

  const [fila] = await db
    .select({ creadoPor: fincas.creadoPor })
    .from(fincas)
    .where(
      and(
        eq(fincas.id, fincaId),
        or(eq(fincas.creadoPor, usuario.id), exists(enMisPaseos))
      )
    )
    .limit(1)

  if (!fila) noEncontrado('esa finca')
  return { usuario, esMia: fila.creadoPor === usuario.id }
}
