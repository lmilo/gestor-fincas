import { describe, expect, it } from 'vitest'
import { calcularItem, personasAplicables } from '../server/utils/calculo/cantidades'
import { huesped, item, producto } from './ayudas'

describe('personasAplicables', () => {
  it('cuenta solo confirmados', () => {
    const gente = [
      huesped({ estado: 'confirmado' }),
      huesped({ estado: 'pendiente' }),
      huesped({ estado: 'rechazado' })
    ]
    expect(personasAplicables(producto(), gente)).toBe(1)
  })

  it('resta vegetarianos y veganos de la carne', () => {
    const gente = [
      huesped({ restriccion: 'ninguna' }),
      huesped({ restriccion: 'vegetariano' }),
      huesped({ restriccion: 'vegano' })
    ]
    const carne = producto({ excluyeVegetarianos: true })
    expect(personasAplicables(carne, gente)).toBe(1)
  })

  it('no resta a quien tiene una alergia: puede ser al maní y comer carne', () => {
    const gente = [huesped({ restriccion: 'alergia' }), huesped({ restriccion: 'ninguna' })]
    expect(personasAplicables(producto({ excluyeVegetarianos: true }), gente)).toBe(2)
  })

  it('para licor cuenta solo a quienes toman', () => {
    const gente = [huesped({ tomaLicor: true }), huesped({ tomaLicor: false })]
    expect(personasAplicables(producto({ tipo: 'licor' }), gente)).toBe(1)
  })

  it('un vegetariano sí cuenta para el licor: la restricción es de comida', () => {
    const gente = [huesped({ restriccion: 'vegano', tomaLicor: true })]
    const trago = producto({ tipo: 'licor', excluyeVegetarianos: true })
    expect(personasAplicables(trago, gente)).toBe(1)
  })
})

describe('calcularItem', () => {
  it('multiplica ración por personas y días, y redondea a la presentación', () => {
    // 100 g × 14 personas × 2 días = 2 800 g; con bolsas de 500 g son 6 bolsas
    const gente = Array.from({ length: 14 }, () => huesped())
    const r = calcularItem(item(), gente, 2)
    expect(r.cantidadSugerida).toBe(2800)
    expect(r.unidades).toBe(6)
  })

  it('redondea siempre hacia arriba: media bolsa no se vende', () => {
    const gente = [huesped()]
    const r = calcularItem(item({ producto: producto({ racionPorPersonaDia: 1 }) }), gente, 1)
    expect(r.cantidadSugerida).toBe(1)
    expect(r.unidades).toBe(1)
  })

  it('la cantidad escrita a mano manda sobre la calculada', () => {
    const gente = Array.from({ length: 10 }, () => huesped())
    const r = calcularItem(item({ cantidadOverride: 1000 }), gente, 2)
    expect(r.cantidadSugerida).toBe(2000)
    expect(r.cantidadFinal).toBe(1000)
    expect(r.esOverride).toBe(true)
    expect(r.unidades).toBe(2)
  })

  it('un override de cero es un override, no un valor ausente', () => {
    const gente = Array.from({ length: 10 }, () => huesped())
    const r = calcularItem(item({ cantidadOverride: 0 }), gente, 2)
    expect(r.esOverride).toBe(true)
    expect(r.unidades).toBe(0)
  })

  it('sin nadie confirmado no hay nada que comprar', () => {
    const r = calcularItem(item(), [huesped({ estado: 'pendiente' })], 2)
    expect(r.personas).toBe(0)
    expect(r.unidades).toBe(0)
  })
})
