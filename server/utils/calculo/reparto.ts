import type { HuespedCalculo, ParametrosPaseo, VehiculoCalculo } from './tipos'
import { confirmados } from './cantidades'

export interface LineaHuesped {
  huespedId: number
  nombre: string
  finca: number
  mercado: number
  licor: number
  transporte: number
  total: number
  pagoRealizado: boolean
  /** Lo que ya puso, sumando sus abonos */
  abonado: number
  /**
   * Positivo: le falta. Negativo: puso de mas y hay que devolverle.
   *
   * Se calcula, no se guarda: la cuota cambia cada vez que se agrega un producto
   * o se confirma a alguien, asi que un saldo guardado quedaria viejo enseguida.
   */
  saldo: number
}

export interface Liquidacion {
  lineas: LineaHuesped[]
  confirmados: number
  bebedores: number
  costos: { finca: number; mercado: number; licor: number; transporte: number; total: number }
  recaudado: number
  pendiente: number
  /**
   * El balance de la vaca, que es lo que la gente pregunta primero.
   *
   * `falta` y `sobra` van separados en vez de un solo numero con signo porque
   * las dos cosas pueden pasar a la vez: dos personas deben y una puso de mas.
   * Un neto de cero escondería que hay plata por devolver.
   */
  balance: {
    /** Suma de lo que deben quienes van cortos */
    falta: number
    /** Suma de lo que hay que devolverle a quienes pusieron de mas */
    sobra: number
    /** Cuantas personas van al dia (saldo en cero) */
    alDia: number
  }
  /**
   * Los pesos sueltos que sobraron al dividir, con el nombre de quien cargo con
   * cada uno. Se expone para poder mostrarlo: nadie tiene que preguntarse por
   * que a uno le tocaron unos pesos mas que al de al lado.
   */
  residuos: { concepto: string; pesos: number; huespedId: number }[]
}

/**
 * Reparte un monto entero en pesos entre varias personas.
 *
 * La division rara vez da exacta. El residuo se le carga a las primeras
 * personas de la lista — que llega ordenada alfabeticamente — un peso a cada
 * una, en vez de perderse por redondeo. Asi la suma de las cuotas es siempre
 * igual al costo, al peso.
 */
export function repartir(monto: number, ids: readonly number[]): Map<number, number> {
  const cuotas = new Map<number, number>()
  if (!ids.length || monto <= 0) {
    for (const id of ids) cuotas.set(id, 0)
    return cuotas
  }
  const base = Math.floor(monto / ids.length)
  let residuo = monto - base * ids.length
  for (const id of ids) {
    const extra = residuo > 0 ? 1 : 0
    residuo -= extra
    cuotas.set(id, base + extra)
  }
  return cuotas
}

/**
 * Reparte y anota quien cargo con el sobrante, persona por persona.
 *
 * El residuo no se le carga entero a uno: se reparte de a un peso entre los
 * primeros. Reportarlo como un solo monto en la primera persona haria que la
 * pantalla dijera "+4" a alguien que solo puso 1 peso mas.
 */
function repartirYAnotar(
  monto: number,
  ids: readonly number[],
  concepto: string,
  residuos: Liquidacion['residuos']
): Map<number, number> {
  const cuotas = repartir(monto, ids)
  if (!ids.length) return cuotas
  const base = Math.floor(monto / ids.length)
  for (const id of ids) {
    const extra = (cuotas.get(id) ?? 0) - base
    if (extra > 0) residuos.push({ concepto, pesos: extra, huespedId: id })
  }
  return cuotas
}

/**
 * Cuanto le toca a cada uno.
 *
 * Todos van las mismas noches y todos son adultos, asi que finca y mercado se
 * reparten en partes iguales entre los confirmados. El licor depende del ajuste
 * del paseo, y el transporte de su modo.
 */
export function liquidar(input: {
  gente: readonly HuespedCalculo[]
  parametros: ParametrosPaseo
  costoFinca: number
  costoMercado: number
  costoLicor: number
  vehiculos: readonly VehiculoCalculo[]
  /** Cuanto lleva abonado cada huesped, por id */
  abonadoPorHuesped?: Readonly<Record<number, number>>
}): Liquidacion {
  const { gente, parametros, costoFinca, costoMercado, costoLicor, vehiculos } = input
  const abonado = input.abonadoPorHuesped ?? {}

  // Alfabetico y estable: el residuo siempre cae en la misma persona mientras
  // no cambie la lista, en vez de saltar de una a otra en cada recalculo.
  const vivos = confirmados(gente).toSorted((a, b) =>
    a.nombreCompleto.localeCompare(b.nombreCompleto, 'es')
  )
  const ids = vivos.map((h) => h.id)
  const residuos: Liquidacion['residuos'] = []

  const cuotaFinca = repartirYAnotar(costoFinca, ids, 'Finca', residuos)
  const cuotaMercado = repartirYAnotar(costoMercado, ids, 'Mercado', residuos)

  const idsLicor =
    parametros.prorrateoLicor === 'todos' ? ids : vivos.filter((h) => h.tomaLicor).map((h) => h.id)
  const cuotaLicor = repartirYAnotar(costoLicor, idsLicor, 'Licor', residuos)

  const { cuotas: cuotaTransporte, costoTotal: costoTransporte } = repartirTransporte(
    vivos,
    parametros,
    vehiculos,
    residuos
  )

  const lineas: LineaHuesped[] = vivos.map((h) => {
    const finca = cuotaFinca.get(h.id) ?? 0
    const mercado = cuotaMercado.get(h.id) ?? 0
    const licor = cuotaLicor.get(h.id) ?? 0
    const transporte = cuotaTransporte.get(h.id) ?? 0
    const cuota = finca + mercado + licor + transporte
    const yaPuso = abonado[h.id] ?? 0
    return {
      huespedId: h.id,
      nombre: h.nombreCompleto,
      finca,
      mercado,
      licor,
      transporte,
      total: cuota,
      pagoRealizado: h.pagoRealizado,
      abonado: yaPuso,
      saldo: cuota - yaPuso
    }
  })

  const total = costoFinca + costoMercado + costoLicor + costoTransporte
  // Lo recaudado son los abonos de verdad, no las cuotas de quien tiene el
  // check puesto: alguien puede estar marcado como pagado sin que se haya
  // registrado el abono, y al contrario.
  const recaudado = lineas.reduce((s, l) => s + l.abonado, 0)

  return {
    lineas,
    confirmados: vivos.length,
    bebedores: vivos.filter((h) => h.tomaLicor).length,
    costos: {
      finca: costoFinca,
      mercado: costoMercado,
      licor: costoLicor,
      transporte: costoTransporte,
      total
    },
    recaudado,
    pendiente: total - recaudado,
    balance: {
      falta: lineas.reduce((s, l) => s + Math.max(0, l.saldo), 0),
      sobra: lineas.reduce((s, l) => s + Math.max(0, -l.saldo), 0),
      alDia: lineas.filter((l) => l.saldo === 0).length
    },
    residuos
  }
}

function repartirTransporte(
  vivos: readonly HuespedCalculo[],
  parametros: ParametrosPaseo,
  vehiculos: readonly VehiculoCalculo[],
  residuos: Liquidacion['residuos']
): { cuotas: Map<number, number>; costoTotal: number } {
  const cuotas = new Map<number, number>(vivos.map((h) => [h.id, 0]))

  // Quien llega por su cuenta queda fuera del cobro, en cualquier modo
  const usanTransporte = vivos.filter((h) => !h.llegaPorSuCuenta)
  const idsTransporte = usanTransporte.map((h) => h.id)

  switch (parametros.modoTransporte) {
    case 'sin_transporte':
      return { cuotas, costoTotal: 0 }

    case 'global': {
      const monto = parametros.transporteMontoGlobal
      const reparto = repartirYAnotar(monto, idsTransporte, 'Transporte', residuos)
      for (const [id, v] of reparto) cuotas.set(id, v)
      return { cuotas, costoTotal: idsTransporte.length ? monto : 0 }
    }

    case 'por_persona': {
      const valor = parametros.transporteValorPersona
      for (const h of usanTransporte) cuotas.set(h.id, valor)
      return { cuotas, costoTotal: valor * usanTransporte.length }
    }

    case 'por_vehiculo': {
      let costoTotal = 0
      const idsValidos = new Set(idsTransporte)
      for (const v of vehiculos) {
        // Solo se reparte entre ocupantes confirmados que no lleguen por su
        // cuenta: un pasajero rechazado no puede cargar con gasolina.
        const ocupantes = v.pasajerosIds.filter((id) => idsValidos.has(id))
        if (!ocupantes.length) continue
        costoTotal += v.gastoTotal
        const reparto = repartirYAnotar(
          v.gastoTotal,
          ocupantes,
          `Transporte · ${v.descripcion}`,
          residuos
        )
        for (const [id, monto] of reparto) cuotas.set(id, (cuotas.get(id) ?? 0) + monto)
      }
      return { cuotas, costoTotal }
    }
  }
}
