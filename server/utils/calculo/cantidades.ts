import type { HuespedCalculo, ItemCalculo, ProductoCalculo } from './tipos'

export interface ItemCalculado {
  itemId: number
  producto: ProductoCalculo
  /** Cuanta gente cuenta para este producto en concreto */
  personas: number
  cantidadSugerida: number
  cantidadFinal: number
  /** Si la persona escribio una cantidad a mano, manda sobre la sugerida */
  esOverride: boolean
  /** Lo que se compra de verdad, en presentaciones enteras */
  unidades: number
  /**
   * Lo que saldria del calculo por raciones, aunque haya un valor a mano.
   *
   * Se expone siempre para poder decir "pusiste 8, la cuenta da 5": sin esto,
   * al escribir una cantidad propia se pierde la referencia y no hay como
   * saber si uno se paso o se quedo corto.
   */
  unidadesSugeridas: number
  comprado: boolean
}

export function confirmados(gente: readonly HuespedCalculo[]): HuespedCalculo[] {
  return gente.filter((h) => h.estado === 'confirmado')
}

/**
 * A cuanta gente le aplica un producto.
 *
 * - Licor: solo quienes marcaron que toman.
 * - Carne y derivados: se restan vegetarianos y veganos. Una alergia no se resta
 *   porque no sabemos a que es: puede ser al mani y comer carne sin problema.
 */
export function personasAplicables(
  producto: Pick<ProductoCalculo, 'tipo' | 'excluyeVegetarianos'>,
  gente: readonly HuespedCalculo[]
): number {
  const vivos = confirmados(gente)
  if (producto.tipo === 'licor') return vivos.filter((h) => h.tomaLicor).length
  if (producto.excluyeVegetarianos) {
    return vivos.filter((h) => h.restriccion !== 'vegetariano' && h.restriccion !== 'vegano').length
  }
  return vivos.length
}

/**
 * Cuanto hay que comprar de un producto.
 *
 * racion x personas x dias, redondeado hacia arriba a la presentacion real que
 * se vende: 2 800 g de arroz con bolsas de 500 g son 6 bolsas, no 5,6.
 */
export function calcularItem(
  item: ItemCalculo,
  gente: readonly HuespedCalculo[],
  diasConsumo: number
): ItemCalculado {
  const personas = personasAplicables(item.producto, gente)
  const cantidadSugerida = item.producto.racionPorPersonaDia * personas * diasConsumo
  const esOverride = item.cantidadOverride !== null && item.cantidadOverride !== undefined
  const cantidadFinal = esOverride ? item.cantidadOverride! : cantidadSugerida
  const presentacion = item.producto.presentacionCantidad || 1

  return {
    itemId: item.id,
    producto: item.producto,
    personas,
    cantidadSugerida,
    cantidadFinal,
    esOverride,
    unidades: Math.ceil(cantidadFinal / presentacion),
    unidadesSugeridas: Math.ceil(cantidadSugerida / presentacion),
    comprado: item.comprado
  }
}

/**
 * Cuanta cantidad equivale a comprar N presentaciones.
 *
 * La interfaz deja escribir presentaciones enteras — seis bolsas de arroz, no
 * 2 800 gramos — porque eso es lo que uno decide parado en el supermercado. El
 * modelo sigue guardando la cantidad en la unidad de medida, que es la unica
 * que se puede comparar entre productos, y esta funcion es el puente.
 */
export function cantidadDesdeUnidades(
  unidades: number,
  producto: Pick<ProductoCalculo, 'presentacionCantidad'>
): number {
  return unidades * (producto.presentacionCantidad || 1)
}
