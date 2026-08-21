import { describe, expect, it } from 'vitest'
import { calcularItem } from '../server/utils/calculo/cantidades'
import {
  costearItem,
  evaluarPresupuesto,
  resumirLista
} from '../server/utils/calculo/precios'
import { huesped, item, precio, producto } from './ayudas'

const TIENDAS = [1, 2, 3] // D1, Ara, Éxito

function costear(i: ReturnType<typeof item>, gente = [huesped()], dias = 1) {
  return costearItem(calcularItem(i, gente, dias), i, TIENDAS)
}

describe('costearItem', () => {
  it('multiplica el precio por las unidades a comprar, no por la cantidad cruda', () => {
    // 100 g × 5 personas × 2 días = 1 000 g → 2 bolsas × $2 000 = $4 000
    const gente = Array.from({ length: 5 }, () => huesped())
    const r = costear(item({ precios: [precio(1, 2000)] }), gente, 2)
    expect(r.unidades).toBe(2)
    expect(r.porTienda[0]!.total).toBe(4000)
  })

  it('elige la tienda más barata cuando nadie eligió una', () => {
    const r = costear(item({ precios: [precio(1, 3000), precio(2, 2500), precio(3, 4000)] }))
    expect(r.tiendaMasBarataId).toBe(2)
    expect(r.tiendaEfectivaId).toBe(2)
  })

  it('respeta la tienda elegida a mano aunque no sea la más barata', () => {
    const r = costear(
      item({ tiendaElegidaId: 3, precios: [precio(1, 3000), precio(2, 2500), precio(3, 4000)] })
    )
    expect(r.tiendaMasBarataId).toBe(2)
    expect(r.tiendaEfectivaId).toBe(3)
    expect(r.costoEfectivo).toBe(4000)
  })

  it('elegir una tienda sin precio no vuelve comprable el producto: cae a la más barata', () => {
    const r = costear(item({ tiendaElegidaId: 3, precios: [precio(1, 3000)] }))
    expect(r.tiendaEfectivaId).toBe(1)
    expect(r.costoEfectivo).toBe(3000)
  })

  it('deja en null la tienda sin dato, sin inventar un cero', () => {
    const r = costear(item({ precios: [precio(1, 3000)] }))
    expect(r.porTienda[1]!.total).toBeNull()
    expect(r.porTienda[1]!.precioUnitario).toBeNull()
  })

  it('marca el producto sin precio en ninguna parte', () => {
    const r = costear(item({ precios: [] }))
    expect(r.sinPrecio).toBe(true)
    expect(r.costoEfectivo).toBeNull()
  })
})

describe('resumirLista', () => {
  const arroz = item({ producto: producto({ nombre: 'Arroz' }), precios: [precio(1, 3000), precio(2, 2000)] })
  const carne = item({
    producto: producto({ nombre: 'Carne', racionPorPersonaDia: 500, presentacionCantidad: 500 }),
    precios: [precio(1, 20000), precio(2, 25000), precio(3, 18000)]
  })

  const items = [costear(arroz), costear(carne)]
  const resumen = resumirLista(items, TIENDAS)

  it('suma el total de cada tienda', () => {
    expect(resumen.porTienda.find((t) => t.tiendaId === 1)!.total).toBe(23000)
    expect(resumen.porTienda.find((t) => t.tiendaId === 2)!.total).toBe(27000)
  })

  it('marca como parcial el total de una tienda con huecos', () => {
    const exito = resumen.porTienda.find((t) => t.tiendaId === 3)!
    expect(exito.parcial).toBe(true)
    expect(exito.itemsSinPrecio).toBe(1)
    // No compite con los completos: solo suma lo que sí tiene precio
    expect(exito.total).toBe(18000)
  })

  it('el óptimo compra cada cosa donde esté más barata', () => {
    // arroz en Ara $2 000 + carne en Éxito $18 000
    expect(resumen.totalOptimo).toBe(20000)
  })

  it('cuenta los productos sin precio en ninguna tienda', () => {
    const conHuerfano = resumirLista([...items, costear(item({ precios: [] }))], TIENDAS)
    expect(conHuerfano.itemsSinNingunPrecio).toBe(1)
    // Y no los suma en ningún total: no se inventa un precio
    expect(conHuerfano.totalOptimo).toBe(20000)
  })
})

describe('evaluarPresupuesto', () => {
  it('sin presupuesto no hay nada que avisar', () => {
    const r = evaluarPresupuesto(0, 500000, 800000)
    expect(r.estado).toBe('sin_presupuesto')
    expect(r.disponible).toBe(0)
  })

  it('holgado mientras se lleve poco del presupuesto', () => {
    expect(evaluarPresupuesto(400000, 100000, 300000).estado).toBe('holgado')
  })

  it('ajustado al acercarse al límite', () => {
    expect(evaluarPresupuesto(400000, 350000, 380000).estado).toBe('ajustado')
  })

  it('distingue "se va a pasar" de "se pasó"', () => {
    // Son avisos distintos: uno llega a tiempo de quitar algo de la lista,
    // el otro ya es un hecho.
    expect(evaluarPresupuesto(400000, 100000, 500000).estado).toBe('se_va_a_pasar')
    expect(evaluarPresupuesto(400000, 450000, 500000).estado).toBe('excedido')
  })

  it('lo disponible puede ser negativo: es lo que se pasó', () => {
    expect(evaluarPresupuesto(400000, 470000, 470000).disponible).toBe(-70000)
  })
})
