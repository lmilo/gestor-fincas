import { eq } from 'drizzle-orm'
import { z } from 'zod'

/**
 * Marca o desmarca una captura de precio como ignorada.
 *
 * Los precios son globales, asi que cualquiera con cuenta puede meter uno malo
 * y afectar los calculos de todos los grupos. Esto lo saca del calculo sin
 * borrar el historico ni quien lo puso: el dato queda para poder auditarlo.
 */
export default defineEventHandler(async (event) => {
  await exigirSesion(event)
  const id = idDeRuta(event)
  const { ignorado } = await leerCuerpo(event, z.object({ ignorado: z.boolean() }))

  const [precio] = await useDb()
    .update(precios)
    .set({ ignorado })
    .where(eq(precios.id, id))
    .returning({ id: precios.id, ignorado: precios.ignorado })

  if (!precio) noEncontrado('ese precio')
  return precio
})
