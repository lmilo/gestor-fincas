import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { contarCatalogosDeFabrica, sembrarCatalogosDeFabrica } from '../db/seed-catalogos'

/**
 * Aplica las migraciones al arrancar, y deja puestos los catalogos de fabrica.
 *
 * En el plan gratuito de Render no hay consola para correr un comando a mano, y
 * un despliegue con la base sin migrar deja la app rota. Migrar al arrancar es
 * lo unico que funciona ahi.
 *
 * Solo en produccion: en desarrollo se corre `pnpm db:migrate` cuando toca, y
 * migrar en cada recarga del dev server seria ruido.
 *
 * Con una sola instancia esto es seguro. Si algun dia hay varias arrancando a la
 * vez, drizzle lleva una tabla de control y la segunda no repite lo aplicado,
 * pero conviene moverlo a un paso de despliegue aparte.
 */
export default defineNitroPlugin(async () => {
  // `import.meta.dev` y no `import.meta.env.PROD`: la segunda no existe en el
  // build de Nitro, así que la condición se resolvía en tiempo de compilación y
  // el plugin entero se eliminaba como código muerto. El contenedor arrancaba
  // sin migrar y sin decir una palabra.
  if (import.meta.dev) return

  const config = useRuntimeConfig()
  if (!config.databaseUrl) {
    console.error('[migrar] falta DATABASE_URL: la aplicación va a fallar')
    return
  }

  try {
    await migrate(useDb(), { migrationsFolder: './server/db/migrations' })
    console.log('[migrar] migraciones al día')

    // Los catalogos de fabrica son datos de referencia, no datos de nadie: sin
    // ellos la pestaña de catalogos arranca vacia y en el plan gratuito no hay
    // consola para sembrarlos. El insert es idempotente contra el unique de
    // (nombre, creadoPor) con NULLS NOT DISTINCT, asi que repetirlo no duplica.
    const { nuevos, faltantes } = await sembrarCatalogosDeFabrica(useDb())
    if (nuevos) {
      console.log(`[migrar] sembrados ${nuevos} catálogos de fábrica`)
    }
    if (faltantes.length) {
      console.log(`[migrar] productos que no encontré para los catálogos: ${faltantes.join(', ')}`)
    }
    if (!nuevos && !(await contarCatalogosDeFabrica(useDb()))) {
      console.warn('[migrar] no hay catálogos de fábrica: ¿falta sembrar los productos?')
    }
  } catch (e) {
    console.error('[migrar] fallaron las migraciones', e)
    // No se relanza: un fallo aqui deja la app arriba para poder leer el log en
    // el panel. Si tumbara el proceso, Render reintentaria en bucle sin dejar
    // rastro de la causa.
  }
})
