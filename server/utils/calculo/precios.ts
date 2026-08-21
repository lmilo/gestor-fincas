import type { ItemCalculado } from './cantidades'
import type { ItemCalculo, PrecioVigente } from './tipos'

export interface CostoPorTienda {
  tiendaId: number
  /** null cuando esa tienda no tiene precio para este producto */
  precioUnitario: number | null
  total: number | null
  capturadoEn: string | Date | null
}

export interface ItemConPrecios extends ItemCalculado {
  porTienda: CostoPorTienda[]
  /** Tienda con el precio mas bajo, entre las que si tienen dato */
  tiendaMasBarataId: number | null
  /** Lo que cuesta de verdad: la tienda elegida a mano, o la mas barata */
  costoEfectivo: number | null
  tiendaEfectivaId: number | null
  sinPrecio: boolean
}

export interface TotalTienda {
  tiendaId: number
  total: number
  /** Cuantos items de la lista no tienen precio en esta tienda */
  itemsSinPrecio: number
  /** Un total con huecos no se compara de igual a igual con uno completo */
  parcial: boolean
}

export interface ResumenLista {
  items: ItemConPrecios[]
  porTienda: TotalTienda[]
  /** Comprando cada cosa donde este mas barata */
  totalOptimo: number
  /** Cuantos items no tienen precio en ninguna tienda */
  itemsSinNingunPrecio: number
  /** Total efectivo: lo que se va a gastar segun las tiendas elegidas */
  totalEfectivo: number
  /**
   * Lo que ya se llevo, sumando solo lo marcado como comprado.
   *
   * Es el numero que importa estando en el supermercado: el total de la lista
   * dice cuanto va a costar todo, pero lo gastado dice cuanto se lleva puesto
   * del presupuesto ahora mismo.
   */
  totalComprado: number
  /** Items marcados como comprados, para poder decir "12 de 56" */
  itemsComprados: number
}

function precioDe(precios: readonly PrecioVigente[], tiendaId: number): PrecioVigente | undefined {
  return precios.find((p) => p.tiendaId === tiendaId)
}

export function costearItem(
  calculado: ItemCalculado,
  item: ItemCalculo,
  tiendaIds: readonly number[]
): ItemConPrecios {
  const porTienda: CostoPorTienda[] = tiendaIds.map((tiendaId) => {
    const p = precioDe(item.precios, tiendaId)
    return {
      tiendaId,
      precioUnitario: p?.valor ?? null,
      total: p ? p.valor * calculado.unidades : null,
      capturadoEn: p?.capturadoEn ?? null
    }
  })

  const conDato = porTienda.filter((t) => t.precioUnitario !== null)
  const masBarata = conDato.length
    ? conDato.reduce((a, b) => (b.precioUnitario! < a.precioUnitario! ? b : a))
    : null

  // La tienda elegida a mano manda, pero solo si de verdad tiene precio:
  // elegir D1 no vuelve comprable un producto que D1 no tiene.
  const elegida =
    item.tiendaElegidaId !== null
      ? (porTienda.find((t) => t.tiendaId === item.tiendaElegidaId && t.total !== null) ?? null)
      : null
  const efectiva = elegida ?? masBarata

  return {
    ...calculado,
    porTienda,
    tiendaMasBarataId: masBarata?.tiendaId ?? null,
    costoEfectivo: efectiva?.total ?? null,
    tiendaEfectivaId: efectiva?.tiendaId ?? null,
    sinPrecio: conDato.length === 0
  }
}

export function resumirLista(items: readonly ItemConPrecios[], tiendaIds: readonly number[]): ResumenLista {
  const porTienda: TotalTienda[] = tiendaIds.map((tiendaId) => {
    let total = 0
    let itemsSinPrecio = 0
    for (const i of items) {
      const t = i.porTienda.find((x) => x.tiendaId === tiendaId)
      if (t?.total === null || t?.total === undefined) itemsSinPrecio++
      else total += t.total
    }
    return { tiendaId, total, itemsSinPrecio, parcial: itemsSinPrecio > 0 }
  })

  return {
    items: [...items],
    porTienda,
    totalOptimo: items.reduce((s, i) => {
      const mejor = i.porTienda
        .filter((t) => t.total !== null)
        .reduce<number | null>((m, t) => (m === null || t.total! < m ? t.total! : m), null)
      return s + (mejor ?? 0)
    }, 0),
    itemsSinNingunPrecio: items.filter((i) => i.sinPrecio).length,
    totalEfectivo: items.reduce((s, i) => s + (i.costoEfectivo ?? 0), 0),
    totalComprado: items.reduce((s, i) => s + (i.comprado ? (i.costoEfectivo ?? 0) : 0), 0),
    itemsComprados: items.filter((i) => i.comprado).length
  }
}

export interface EstadoPresupuesto {
  presupuesto: number
  gastado: number
  /** Lo que costaria terminar la lista completa */
  proyectado: number
  /** Positivo: queda plata. Negativo: se paso. */
  disponible: number
  /**
   * En que va la cosa. Se distingue "se paso" de "va a pasarse" porque exigen
   * reacciones distintas: una es un hecho, la otra es un aviso a tiempo de que
   * hay que quitar algo de la lista.
   */
  estado: 'sin_presupuesto' | 'holgado' | 'ajustado' | 'se_va_a_pasar' | 'excedido'
}

/**
 * Como va el gasto contra lo presupuestado.
 *
 * Sin presupuesto no se inventa ninguno: cero significa "no lo presupuestamos",
 * y en ese caso no hay nada que avisar.
 */
export function evaluarPresupuesto(
  presupuesto: number,
  gastado: number,
  proyectado: number
): EstadoPresupuesto {
  const disponible = presupuesto - gastado

  if (presupuesto <= 0) {
    return { presupuesto: 0, gastado, proyectado, disponible: 0, estado: 'sin_presupuesto' }
  }

  const estado =
    gastado > presupuesto
      ? 'excedido'
      : proyectado > presupuesto
        ? 'se_va_a_pasar'
        : gastado >= presupuesto * 0.85
          ? 'ajustado'
          : 'holgado'

  return { presupuesto, gastado, proyectado, disponible, estado }
}
