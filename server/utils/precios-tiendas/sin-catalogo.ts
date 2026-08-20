import type { ProveedorPrecios, ResultadoProveedor } from './tipos'

/**
 * Para tiendas sin fuente de precios consultable.
 *
 * Hoy solo Ara: su dominio no resuelve y no se le conoce catalogo web con
 * precios por producto. No hay nada que consultar, y fingir un intento que
 * siempre falla seria peor que decirlo.
 *
 * Si aparece una fuente estable, se escribe un proveedor de verdad y se cambia
 * `soportaScraping` de la tienda a true. Si resulta que corre sobre VTEX, basta
 * una linea en el registro de `index.ts`, como paso con D1.
 */
export function proveedorSinCatalogo(slug: string, tienda: string): ProveedorPrecios {
  return {
    slug,
    async buscar(): Promise<ResultadoProveedor> {
      return {
        estado: 'no_disponible',
        motivo: `${tienda} no publica precios consultables. Captúralos a mano.`
      }
    }
  }
}
