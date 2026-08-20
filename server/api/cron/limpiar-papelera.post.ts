import { and, isNotNull, lt } from 'drizzle-orm'

const DIAS_EN_PAPELERA = 30

/**
 * Borra de verdad los paseos que llevan mas de 30 dias en la papelera.
 *
 * Lo dispara un cron externo, no una tarea interna: en el plan gratuito de
 * Render el servicio duerme sin trafico, asi que una tarea programada dentro de
 * la app no se ejecutaria. Se protege con un secreto en la cabecera porque el
 * endpoint es publico y borra datos.
 */
export default defineEventHandler(async (event) => {
  const secreto = useRuntimeConfig().cronSecret
  if (!secreto) throw errorApp(503, 'La limpieza no está configurada')
  if (getRequestHeader(event, 'x-cron-secret') !== secreto) {
    // 404 y no 401: al que no trae el secreto no se le confirma que esto existe
    throw errorApp(404, 'No existe esa ruta')
  }

  const limite = new Date(Date.now() - DIAS_EN_PAPELERA * 86_400_000)

  const borrados = await useDb()
    .delete(paseos)
    .where(and(isNotNull(paseos.eliminadoEn), lt(paseos.eliminadoEn, limite)))
    .returning({ id: paseos.id, nombre: paseos.nombre })

  if (borrados.length) {
    console.log(`[papelera] borrados ${borrados.length} paseos con más de ${DIAS_EN_PAPELERA} días`)
  }

  return { borrados: borrados.length }
})
