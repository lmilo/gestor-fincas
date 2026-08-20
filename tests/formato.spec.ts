import { describe, expect, it } from 'vitest'
import {
  cantidad,
  fechaCorta,
  haceCuanto,
  noches,
  pesos,
  precioEstaViejo,
  rangoFechas
} from '../shared/utils/formato'

describe('pesos', () => {
  it('formatea en pesos colombianos sin decimales', () => {
    expect(pesos(1250000).replace(/ /g, ' ')).toMatch(/1\.250\.000/)
  })

  it('un valor ausente es un guión, no un cero', () => {
    // Un cero dice "cuesta nada"; un guión dice "no sabemos". No es lo mismo.
    expect(pesos(null)).toBe('—')
    expect(pesos(undefined)).toBe('—')
  })

  it('redondea a peso entero', () => {
    expect(pesos(1500.7).replace(/ /g, ' ')).toMatch(/1\.501/)
  })
})

describe('cantidad', () => {
  it('sube a kilos y litros cuando pasa de mil', () => {
    expect(cantidad(2800, 'g')).toBe('2,8 kg')
    expect(cantidad(1500, 'ml')).toBe('1,5 L')
  })

  it('mantiene la unidad pequeña por debajo de mil', () => {
    expect(cantidad(800, 'g')).toBe('800 g')
    expect(cantidad(250, 'ml')).toBe('250 ml')
  })

  it('las unidades no se convierten', () => {
    expect(cantidad(6, 'unidad')).toBe('6 und')
    expect(cantidad(2000, 'unidad')).toBe('2.000 und')
  })
})

describe('fechas', () => {
  it('lee la fecha ISO como local, no como UTC', () => {
    // new Date('2026-12-12') en UTC-5 daría el 11 de diciembre
    expect(fechaCorta('2026-12-12')).toBe('12 dic 2026')
  })

  it('compacta el rango cuando cae en el mismo mes', () => {
    expect(rangoFechas('2026-12-12', '2026-12-14')).toBe('12–14 dic 2026')
  })

  it('abre el rango cuando cruza de mes', () => {
    expect(rangoFechas('2026-11-28', '2026-12-02')).toBe('28 nov – 2 dic 2026')
  })

  it('cuenta noches, no días', () => {
    expect(noches('2026-12-12', '2026-12-14')).toBe(2)
    expect(noches('2026-12-12', '2026-12-12')).toBe(0)
  })
})

describe('haceCuanto', () => {
  const ahora = new Date('2026-08-19T12:00:00Z')

  it('dice hoy y ayer en vez de números', () => {
    expect(haceCuanto(new Date('2026-08-19T08:00:00Z'), ahora)).toBe('hoy')
    expect(haceCuanto(new Date('2026-08-18T08:00:00Z'), ahora)).toBe('ayer')
  })

  it('pasa a meses cuando los días dejan de decir algo', () => {
    expect(haceCuanto(new Date('2026-08-14T12:00:00Z'), ahora)).toBe('hace 5 días')
    expect(haceCuanto(new Date('2026-06-19T12:00:00Z'), ahora)).toBe('hace 2 meses')
  })

  it('sin fecha, nunca', () => {
    expect(haceCuanto(null, ahora)).toBe('nunca')
  })
})

describe('precioEstaViejo', () => {
  const ahora = new Date('2026-08-19T12:00:00Z')

  it('un precio de hace una semana sigue siendo bueno', () => {
    expect(precioEstaViejo(new Date('2026-08-12T12:00:00Z'), ahora)).toBe(false)
  })

  it('pasado el mes se marca para que nadie lo tome por actual', () => {
    expect(precioEstaViejo(new Date('2026-07-01T12:00:00Z'), ahora)).toBe(true)
  })
})
