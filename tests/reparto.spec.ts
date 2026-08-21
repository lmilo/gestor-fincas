import { describe, expect, it } from 'vitest'
import { liquidar, repartir } from '../server/utils/calculo/reparto'
import type { ParametrosPaseo } from '../server/utils/calculo/tipos'
import { huesped } from './ayudas'

const BASE: ParametrosPaseo = {
  diasConsumo: 2,
  modoTransporte: 'sin_transporte',
  transporteMontoGlobal: 0,
  transporteValorPersona: 0,
  prorrateoLicor: 'solo_bebedores'
}

function correr(over: Partial<Parameters<typeof liquidar>[0]> = {}) {
  return liquidar({
    gente: [],
    parametros: BASE,
    costoFinca: 0,
    costoMercado: 0,
    costoLicor: 0,
    vehiculos: [],
    ...over
  })
}

describe('repartir', () => {
  it('reparte exacto cuando la división da entera', () => {
    const r = repartir(900, [1, 2, 3])
    expect([...r.values()]).toEqual([300, 300, 300])
  })

  it('no pierde pesos por redondeo: la suma siempre da el monto', () => {
    const r = repartir(1000, [1, 2, 3])
    expect([...r.values()]).toEqual([334, 333, 333])
    expect([...r.values()].reduce((a, b) => a + b)).toBe(1000)
  })

  it('sin gente no reparte nada', () => {
    expect(repartir(1000, []).size).toBe(0)
  })

  it('un monto de cero deja a todos en cero', () => {
    expect([...repartir(0, [1, 2]).values()]).toEqual([0, 0])
  })
})

describe('liquidar', () => {
  it('reparte finca y mercado en partes iguales entre confirmados', () => {
    const gente = [huesped({ id: 1 }), huesped({ id: 2 }), huesped({ id: 3, estado: 'pendiente' })]
    const r = correr({ gente, costoFinca: 600000, costoMercado: 200000 })

    expect(r.confirmados).toBe(2)
    expect(r.lineas).toHaveLength(2)
    expect(r.lineas[0]!.finca).toBe(300000)
    expect(r.lineas[0]!.mercado).toBe(100000)
    expect(r.lineas[0]!.total).toBe(400000)
  })

  it('la suma de las cuotas es exactamente el costo del paseo, al peso', () => {
    const gente = Array.from({ length: 7 }, (_, i) => huesped({ id: i + 1 }))
    const r = correr({ gente, costoFinca: 1000000, costoMercado: 333333, costoLicor: 99999 })

    const sumado = r.lineas.reduce((s, l) => s + l.total, 0)
    expect(sumado).toBe(r.costos.total)
  })

  it('expone el residuo para poder explicar por qué a alguien le tocó un peso más', () => {
    const gente = [huesped({ id: 1 }), huesped({ id: 2 }), huesped({ id: 3 })]
    const r = correr({ gente, costoFinca: 1000 })

    expect(r.residuos).toEqual([{ concepto: 'Finca', pesos: 1, huespedId: 1 }])
    expect(r.lineas[0]!.finca).toBe(334)
    expect(r.lineas[1]!.finca).toBe(333)
  })

  it('reparte el sobrante de a un peso, y anota a cada quien lo suyo', () => {
    // 4 pesos sobrantes entre 6 personas son 1 peso a cada una de las 4
    // primeras — no 4 pesos a la primera. Decir lo segundo sería mentir en
    // pantalla sobre lo que de verdad pagó esa persona.
    const gente = Array.from({ length: 6 }, (_, i) =>
      huesped({ id: i + 1, nombreCompleto: `Persona ${String.fromCharCode(65 + i)}` })
    )
    const r = correr({ gente, costoMercado: 246700 })

    expect(r.residuos).toHaveLength(4)
    expect(r.residuos.every((x) => x.pesos === 1)).toBe(true)
    expect(r.residuos.map((x) => x.huespedId)).toEqual([1, 2, 3, 4])

    expect(r.lineas.slice(0, 4).map((l) => l.mercado)).toEqual([41117, 41117, 41117, 41117])
    expect(r.lineas.slice(4).map((l) => l.mercado)).toEqual([41116, 41116])
    expect(r.lineas.reduce((s, l) => s + l.mercado, 0)).toBe(246700)
  })

  it('el residuo cae siempre en la misma persona: orden alfabético, no de inserción', () => {
    const gente = [
      huesped({ id: 1, nombreCompleto: 'Zulema' }),
      huesped({ id: 2, nombreCompleto: 'Andrés' }),
      huesped({ id: 3, nombreCompleto: 'Manuel' })
    ]
    const r = correr({ gente, costoFinca: 1000 })

    expect(r.lineas.map((l) => l.nombre)).toEqual(['Andrés', 'Manuel', 'Zulema'])
    expect(r.residuos[0]!.huespedId).toBe(2)
  })

  describe('licor', () => {
    const gente = [
      huesped({ id: 1, nombreCompleto: 'Ana', tomaLicor: true }),
      huesped({ id: 2, nombreCompleto: 'Beto', tomaLicor: true }),
      huesped({ id: 3, nombreCompleto: 'Caro', tomaLicor: false })
    ]

    it('solo lo pagan quienes toman, si así está el paseo', () => {
      const r = correr({ gente, costoLicor: 300000 })
      expect(r.lineas.find((l) => l.nombre === 'Ana')!.licor).toBe(150000)
      expect(r.lineas.find((l) => l.nombre === 'Caro')!.licor).toBe(0)
    })

    it('lo paga todo el mundo cuando el paseo lo dice', () => {
      const r = correr({
        gente,
        costoLicor: 300000,
        parametros: { ...BASE, prorrateoLicor: 'todos' }
      })
      expect(r.lineas.find((l) => l.nombre === 'Caro')!.licor).toBe(100000)
    })

    it('si nadie toma, el licor no le cae a nadie', () => {
      const abstemios = [huesped({ id: 1, tomaLicor: false }), huesped({ id: 2, tomaLicor: false })]
      const r = correr({ gente: abstemios, costoLicor: 300000 })
      expect(r.lineas.every((l) => l.licor === 0)).toBe(true)
    })
  })

  describe('transporte', () => {
    const gente = [
      huesped({ id: 1, nombreCompleto: 'Ana' }),
      huesped({ id: 2, nombreCompleto: 'Beto' }),
      huesped({ id: 3, nombreCompleto: 'Caro', llegaPorSuCuenta: true })
    ]

    it('modo global: se divide entre quienes lo usan, no entre todos', () => {
      const r = correr({
        gente,
        parametros: { ...BASE, modoTransporte: 'global', transporteMontoGlobal: 800000 }
      })
      expect(r.lineas.find((l) => l.nombre === 'Ana')!.transporte).toBe(400000)
      expect(r.lineas.find((l) => l.nombre === 'Caro')!.transporte).toBe(0)
      expect(r.costos.transporte).toBe(800000)
    })

    it('modo por persona: valor fijo, salvo a quien llega por su cuenta', () => {
      const r = correr({
        gente,
        parametros: { ...BASE, modoTransporte: 'por_persona', transporteValorPersona: 35000 }
      })
      expect(r.lineas.find((l) => l.nombre === 'Beto')!.transporte).toBe(35000)
      expect(r.lineas.find((l) => l.nombre === 'Caro')!.transporte).toBe(0)
      expect(r.costos.transporte).toBe(70000)
    })

    it('modo por vehículo: cada carro se divide entre sus ocupantes', () => {
      const cuatro = [
        huesped({ id: 1, nombreCompleto: 'Ana' }),
        huesped({ id: 2, nombreCompleto: 'Beto' }),
        huesped({ id: 3, nombreCompleto: 'Caro' }),
        huesped({ id: 4, nombreCompleto: 'Dani' })
      ]
      const r = correr({
        gente: cuatro,
        parametros: { ...BASE, modoTransporte: 'por_vehiculo' },
        vehiculos: [
          { id: 1, descripcion: 'Carro de Ana', gastoTotal: 180000, pasajerosIds: [1, 2] },
          { id: 2, descripcion: 'Carro de Caro', gastoTotal: 150000, pasajerosIds: [3, 4] }
        ]
      })
      expect(r.lineas.find((l) => l.nombre === 'Ana')!.transporte).toBe(90000)
      expect(r.lineas.find((l) => l.nombre === 'Dani')!.transporte).toBe(75000)
      expect(r.costos.transporte).toBe(330000)
    })

    it('un pasajero no confirmado no carga con la gasolina', () => {
      const conPendiente = [
        huesped({ id: 1, nombreCompleto: 'Ana' }),
        huesped({ id: 2, nombreCompleto: 'Beto', estado: 'pendiente' })
      ]
      const r = correr({
        gente: conPendiente,
        parametros: { ...BASE, modoTransporte: 'por_vehiculo' },
        vehiculos: [{ id: 1, descripcion: 'Carro', gastoTotal: 100000, pasajerosIds: [1, 2] }]
      })
      expect(r.lineas).toHaveLength(1)
      expect(r.lineas[0]!.transporte).toBe(100000)
    })

    it('un carro sin ocupantes válidos no suma su gasto al paseo', () => {
      const r = correr({
        gente: [huesped({ id: 1 })],
        parametros: { ...BASE, modoTransporte: 'por_vehiculo' },
        vehiculos: [{ id: 1, descripcion: 'Carro vacío', gastoTotal: 100000, pasajerosIds: [] }]
      })
      expect(r.costos.transporte).toBe(0)
    })

    it('quien no va en ningún carro no paga transporte', () => {
      const r = correr({
        gente: [huesped({ id: 1, nombreCompleto: 'Ana' }), huesped({ id: 2, nombreCompleto: 'Beto' })],
        parametros: { ...BASE, modoTransporte: 'por_vehiculo' },
        vehiculos: [{ id: 1, descripcion: 'Carro', gastoTotal: 100000, pasajerosIds: [1] }]
      })
      expect(r.lineas.find((l) => l.nombre === 'Beto')!.transporte).toBe(0)
    })
  })

  describe('recaudo', () => {
    /**
     * Antes el recaudo se calculaba sumando la cuota de quien tuviera el check
     * de pagado. Eso daba por bueno un supuesto que no se cumple: que quien
     * está marcado pagó exactamente su cuota, ni un peso más ni menos.
     *
     * Ahora sale de los abonos registrados, que es plata que de verdad entró.
     * El check pasó a significar otra cosa: "esta cuenta está cerrada".
     */
    it('suma los abonos registrados y deja ver lo que falta', () => {
      const gente = [
        huesped({ id: 1, nombreCompleto: 'Ana' }),
        huesped({ id: 2, nombreCompleto: 'Beto' })
      ]
      const r = correr({ gente, costoFinca: 400000, abonadoPorHuesped: { 1: 200000 } })
      expect(r.recaudado).toBe(200000)
      expect(r.pendiente).toBe(200000)
    })

    it('un check sin abono registrado no cuenta como plata recibida', () => {
      const gente = [huesped({ id: 1, pagoRealizado: true }), huesped({ id: 2 })]
      const r = correr({ gente, costoFinca: 400000 })
      expect(r.recaudado).toBe(0)
      expect(r.pendiente).toBe(400000)
    })
  })

  it('sin confirmados no hay líneas ni división por cero', () => {
    const r = correr({ gente: [huesped({ estado: 'pendiente' })], costoFinca: 500000 })
    expect(r.lineas).toHaveLength(0)
    expect(r.confirmados).toBe(0)
    expect(Number.isFinite(r.costos.total)).toBe(true)
  })
})

/**
 * Abonos y saldos.
 *
 * El pago empezó siendo un sí/no, y con un grupo que paga junto alcanzaba. En la
 * práctica la plata entra de a poco, y sin registro nadie sabe cuánto lleva
 * puesto cada uno. El saldo se calcula: la cuota cambia cada vez que se agrega
 * un producto, así que guardarlo sería garantizar que quede viejo.
 */
describe('abonos y saldo por huésped', () => {
  const tres = [
    huesped({ id: 1, nombreCompleto: 'Ana' }),
    huesped({ id: 2, nombreCompleto: 'Beto' }),
    huesped({ id: 3, nombreCompleto: 'Caro' })
  ]

  it('sin abonos, cada uno debe su cuota completa', () => {
    const r = correr({ gente: tres, costoFinca: 900000 })
    expect(r.lineas.map((l) => l.saldo)).toEqual([300000, 300000, 300000])
    expect(r.balance.falta).toBe(900000)
    expect(r.balance.sobra).toBe(0)
    expect(r.recaudado).toBe(0)
  })

  it('un abono parcial baja el saldo sin cerrarlo', () => {
    const r = correr({ gente: tres, costoFinca: 900000, abonadoPorHuesped: { 1: 100000 } })
    const ana = r.lineas.find((l) => l.nombre === 'Ana')!
    expect(ana.abonado).toBe(100000)
    expect(ana.saldo).toBe(200000)
    expect(r.recaudado).toBe(100000)
    expect(r.balance.falta).toBe(800000)
  })

  it('quien paga exacto queda al día', () => {
    const r = correr({ gente: tres, costoFinca: 900000, abonadoPorHuesped: { 2: 300000 } })
    expect(r.lineas.find((l) => l.nombre === 'Beto')!.saldo).toBe(0)
    expect(r.balance.alDia).toBe(1)
  })

  it('quien puso de más aparece con saldo negativo: hay que devolverle', () => {
    const r = correr({ gente: tres, costoFinca: 900000, abonadoPorHuesped: { 3: 500000 } })
    expect(r.lineas.find((l) => l.nombre === 'Caro')!.saldo).toBe(-200000)
    expect(r.balance.sobra).toBe(200000)
  })

  it('falta y sobra se reportan aparte, no como un neto', () => {
    // Dos deben y uno puso de más: un neto de cero escondería que hay plata
    // por devolver y plata por cobrar al mismo tiempo.
    const r = correr({
      gente: tres,
      costoFinca: 900000,
      abonadoPorHuesped: { 1: 0, 2: 0, 3: 900000 }
    })
    expect(r.balance.falta).toBe(600000)
    expect(r.balance.sobra).toBe(600000)
  })

  it('lo recaudado son los abonos, no las cuotas de quien tiene el check', () => {
    // Alguien puede estar marcado como pagado sin abono registrado, y al revés
    const conCheck = [
      huesped({ id: 1, nombreCompleto: 'Ana', pagoRealizado: true }),
      huesped({ id: 2, nombreCompleto: 'Beto' })
    ]
    const r = correr({ gente: conCheck, costoFinca: 400000, abonadoPorHuesped: { 2: 50000 } })
    expect(r.recaudado).toBe(50000)
    expect(r.lineas.find((l) => l.nombre === 'Ana')!.saldo).toBe(200000)
  })
})
