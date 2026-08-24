import { proveedorSinCatalogo } from './sin-catalogo'
import { proveedorVtex } from './vtex'
import type { CandidatoPrecio, ProveedorPrecios } from './tipos'

export * from './tipos'

/**
 * Que tienda se puede consultar y como.
 *
 * Exito y D1 corren sobre VTEX y exponen su catalogo con precios en la misma
 * ruta, asi que comparten adaptador. De Ara no hay fuente: su dominio no
 * resuelve y no se le conoce catalogo web con precios.
 */
const PROVEEDORES: Record<string, ProveedorPrecios> = {
  exito: proveedorVtex({ slug: 'exito', host: 'www.exito.com', nombre: 'Éxito' }),
  d1: proveedorVtex({ slug: 'd1', host: 'www.d1.com.co', nombre: 'D1' }),
  ara: proveedorSinCatalogo('ara', 'Ara')
}

export interface EstadoTienda {
  tiendaId: number
  tienda: string
  estado: 'ok' | 'no_disponible' | 'error' | 'sin_proveedor'
  motivo?: string
  encontrados: number
}

export interface BusquedaPrecios {
  resultados: (CandidatoPrecio & { productoId: number })[]
  tiendas: EstadoTienda[]
}

/**
 * Consulta las tiendas en paralelo y devuelve candidatos **sin guardar nada**.
 *
 * Que el humano confirme el match no es burocracia: buscando "arroz" en D1
 * vuelve un "Kit #3 Donación - Alimentos", y en Exito un bloqueador solar.
 * Guardar el primer resultado automaticamente meteria precios falsos en las
 * cuentas del paseo, que es el error que este sistema existe para evitar.
 */
export async function buscarPrecios(
  productoId: number,
  termino: string,
  listaTiendas: readonly { id: number; slug: string; nombre: string; soportaScraping: boolean }[],
  opciones: { timeoutMs: number; userAgent: string; maximo?: number }
): Promise<BusquedaPrecios> {
  const config = {
    timeoutMs: opciones.timeoutMs,
    userAgent: opciones.userAgent,
    // Veinte y no seis: buscando «Aguardiente» en Exito, el Antioqueño garrafa
    // sale en la posicion 16 y con seis resultados parecia que no existiera. Y
    // veinte y no cuarenta porque VTEX devuelve el producto completo: cuarenta
    // son 2,5 MB de JSON por tienda, en una instancia de 512 MB.
    maximo: opciones.maximo ?? 20
  }

  const consultas = listaTiendas.map(
    async (t): Promise<{ estado: EstadoTienda; candidatos: CandidatoPrecio[] }> => {
      const proveedor = PROVEEDORES[t.slug]
      if (!proveedor) {
        return {
          estado: { tiendaId: t.id, tienda: t.nombre, estado: 'sin_proveedor', encontrados: 0 },
          candidatos: []
        }
      }

      const r = await proveedor.buscar(termino, t.id, config)
      if (r.estado === 'ok') {
        return {
          estado: { tiendaId: t.id, tienda: t.nombre, estado: 'ok', encontrados: r.candidatos.length },
          candidatos: r.candidatos
        }
      }
      return {
        estado: { tiendaId: t.id, tienda: t.nombre, estado: r.estado, motivo: r.motivo, encontrados: 0 },
        candidatos: []
      }
    }
  )

  const salida = await Promise.all(consultas)

  return {
    resultados: salida.flatMap((s) => s.candidatos.map((c) => ({ ...c, productoId }))),
    tiendas: salida.map((s) => s.estado)
  }
}
