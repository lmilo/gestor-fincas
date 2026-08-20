import { fileURLToPath } from 'node:url'
import { $fetch, fetch as fetchCrudo, setup } from '@nuxt/test-utils/e2e'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { CLAVE, CORREO, closeDb, limpiarBase, sembrarMinimo } from './entorno'

/**
 * El paseo entero, de punta a punta: elegir finca, confirmar gente, armar el
 * mercado, poner precios y ver la cuota. Es la prueba de que las piezas
 * encajan, que ningun test unitario puede dar.
 */
await setup({
  rootDir: fileURLToPath(new URL('../..', import.meta.url)),
  server: true,
  browser: false,
  nuxtConfig: { runtimeConfig: { databaseUrl: process.env.DATABASE_URL_TEST } }
})

let datos: Awaited<ReturnType<typeof sembrarMinimo>>
let api: <T = any>(url: string, opciones?: any) => Promise<T>

beforeAll(async () => {
  await limpiarBase()
  datos = await sembrarMinimo()

  const r = await fetchCrudo('/api/auth/login', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: CORREO, password: CLAVE })
  })
  const cookie = r.headers.getSetCookie().join('; ')
  api = (url, opciones = {}) =>
    $fetch(url, { ...opciones, headers: { ...opciones.headers, cookie } })
})

afterAll(async () => {
  await closeDb()
})

describe('un paseo completo', () => {
  it('elige una finca y solo puede haber una elegida', async () => {
    const candidata = await api(`/api/paseos/${datos.paseo.id}/fincas`, {
      method: 'POST',
      body: { fincaId: datos.finca.id }
    })
    await api(`/api/paseos/${datos.paseo.id}/fincas/${candidata.id}`, {
      method: 'PATCH',
      body: { estado: 'elegida' }
    })

    // Una segunda finca elegida desbanca a la primera en vez de reventar
    const otra = await api('/api/fincas', {
      method: 'POST',
      body: { nombre: 'Finca El Roble', capacidadPersonas: 20, valor: 2000000 }
    })
    const segunda = await api(`/api/paseos/${datos.paseo.id}/fincas`, {
      method: 'POST',
      body: { fincaId: otra.id }
    })
    await api(`/api/paseos/${datos.paseo.id}/fincas/${segunda.id}`, {
      method: 'PATCH',
      body: { estado: 'elegida' }
    })

    const lista = await api(`/api/paseos/${datos.paseo.id}/fincas`)
    expect(lista.filter((f: any) => f.estado === 'elegida')).toHaveLength(1)

    // Y se vuelve a la primera, que es la que usa el resto del test
    await api(`/api/paseos/${datos.paseo.id}/fincas/${candidata.id}`, {
      method: 'PATCH',
      body: { estado: 'elegida' }
    })
  })

  it('normaliza a total una finca cotizada por noche', async () => {
    const porNoche = await api('/api/fincas', {
      method: 'POST',
      body: { nombre: 'Finca Por Noche', capacidadPersonas: 10, valor: 500000, modalidadValor: 'por_noche' }
    })
    await api(`/api/paseos/${datos.paseo.id}/fincas`, {
      method: 'POST',
      body: { fincaId: porNoche.id }
    })

    const lista = await api(`/api/paseos/${datos.paseo.id}/fincas`)
    const f = lista.find((x: any) => x.nombre === 'Finca Por Noche')
    // 12 al 14 de diciembre son 2 noches: 500 000 × 2
    expect(f.valorTotal).toBe(1000000)
    expect(f.valorPorPersona).toBe(100000)
  })

  it('confirma huéspedes y el mercado se recalcula solo', async () => {
    for (const n of ['Ana Pérez', 'Beto Gómez', 'Caro Díaz', 'Dani Ruiz']) {
      await api(`/api/paseos/${datos.paseo.id}/huespedes`, {
        method: 'POST',
        body: { nombreCompleto: n, telefono: `300${n.length}${Math.random()}`.slice(0, 12) }
      })
    }

    await api(`/api/paseos/${datos.paseo.id}/items`, {
      method: 'POST',
      body: { productoId: datos.arroz.id }
    })

    const lista = await api(`/api/paseos/${datos.paseo.id}/items?tipo=mercado`)
    const arroz = lista.items[0]
    // 100 g × 4 personas × 3 días = 1 200 g → 3 bolsas de 500 g
    expect(arroz.personas).toBe(4)
    expect(arroz.cantidadSugerida).toBe(1200)
    expect(arroz.unidades).toBe(3)
  })

  it('compara precios entre tiendas y marca los totales parciales', async () => {
    const [d1, ara] = datos.tiendas
    await api(`/api/productos/${datos.arroz.id}/precios`, {
      method: 'POST',
      body: { tiendaId: d1!.id, valor: 3000 }
    })
    await api(`/api/productos/${datos.arroz.id}/precios`, {
      method: 'POST',
      body: { tiendaId: ara!.id, valor: 2500 }
    })

    const lista = await api(`/api/paseos/${datos.paseo.id}/items?tipo=mercado`)
    const arroz = lista.items[0]
    expect(arroz.tiendaMasBarataId).toBe(ara!.id)
    expect(arroz.costoEfectivo).toBe(7500) // 3 bolsas × 2 500

    const exito = lista.porTienda.find((t: any) => t.tiendaId === datos.tiendas[2]!.id)
    expect(exito.parcial).toBe(true)
  })

  it('la captura más reciente es la que manda', async () => {
    const d1 = datos.tiendas[0]!
    await api(`/api/productos/${datos.arroz.id}/precios`, {
      method: 'POST',
      body: { tiendaId: d1.id, valor: 1800 }
    })

    const lista = await api(`/api/paseos/${datos.paseo.id}/items?tipo=mercado`)
    const arroz = lista.items[0]
    expect(arroz.porTienda.find((t: any) => t.tiendaId === d1.id).precioUnitario).toBe(1800)
    expect(arroz.tiendaMasBarataId).toBe(d1.id)
  })

  it('reparte la cuenta y la suma cuadra al peso', async () => {
    const liq = await api(`/api/paseos/${datos.paseo.id}/liquidacion`)

    expect(liq.confirmados).toBe(4)
    expect(liq.costos.finca).toBe(1200000)
    expect(liq.costos.mercado).toBe(5400) // 3 bolsas × 1 800
    expect(liq.lineas).toHaveLength(4)

    const sumado = liq.lineas.reduce((s: number, l: any) => s + l.total, 0)
    expect(sumado).toBe(liq.costos.total)
  })

  it('el transporte por vehículo se divide entre los ocupantes de cada carro', async () => {
    await api(`/api/paseos/${datos.paseo.id}`, {
      method: 'PATCH',
      body: { modoTransporte: 'por_vehiculo' }
    })

    const gente = await api(`/api/paseos/${datos.paseo.id}/huespedes`)
    const carro = await api(`/api/paseos/${datos.paseo.id}/vehiculos`, {
      method: 'POST',
      body: { descripcion: 'Carro de Ana', cupos: 4, gastoTotal: 200000 }
    })
    await api(`/api/paseos/${datos.paseo.id}/vehiculos/${carro.id}/pasajeros`, {
      method: 'PUT',
      body: { huespedIds: gente.slice(0, 2).map((h: any) => h.id) }
    })

    const liq = await api(`/api/paseos/${datos.paseo.id}/liquidacion`)
    const conCarro = liq.lineas.filter((l: any) => l.transporte > 0)
    expect(conCarro).toHaveLength(2)
    expect(conCarro[0].transporte).toBe(100000)
    expect(liq.costos.transporte).toBe(200000)
  })

  it('no deja montar más gente que cupos en un carro', async () => {
    const gente = await api(`/api/paseos/${datos.paseo.id}/huespedes`)
    const chiquito = await api(`/api/paseos/${datos.paseo.id}/vehiculos`, {
      method: 'POST',
      body: { descripcion: 'Moto', cupos: 1, gastoTotal: 30000 }
    })

    await expect(
      api(`/api/paseos/${datos.paseo.id}/vehiculos/${chiquito.id}/pasajeros`, {
        method: 'PUT',
        body: { huespedIds: gente.slice(0, 3).map((h: any) => h.id) }
      })
    ).rejects.toMatchObject({ statusCode: 400 })
  })

  it('mover a alguien de carro lo saca del anterior, no lo duplica', async () => {
    const gente = await api(`/api/paseos/${datos.paseo.id}/huespedes`)
    const carros = await api(`/api/paseos/${datos.paseo.id}/vehiculos`)
    const moto = carros.find((c: any) => c.descripcion === 'Moto')

    // Ana ya va en el primer carro; se la monta en la moto
    await api(`/api/paseos/${datos.paseo.id}/vehiculos/${moto.id}/pasajeros`, {
      method: 'PUT',
      body: { huespedIds: [gente[0].id] }
    })

    const despues = await api(`/api/paseos/${datos.paseo.id}/vehiculos`)
    const veces = despues.filter((c: any) => c.pasajerosIds.includes(gente[0].id))
    expect(veces).toHaveLength(1)
    expect(veces[0].descripcion).toBe('Moto')
  })

  it('marcar pago mueve el recaudo', async () => {
    const gente = await api(`/api/paseos/${datos.paseo.id}/huespedes`)
    await api(`/api/paseos/${datos.paseo.id}/huespedes/${gente[0].id}`, {
      method: 'PATCH',
      body: { pagoRealizado: true }
    })

    const liq = await api(`/api/paseos/${datos.paseo.id}/liquidacion`)
    const linea = liq.lineas.find((l: any) => l.huespedId === gente[0].id)
    expect(liq.recaudado).toBe(linea.total)
    expect(liq.recaudado + liq.pendiente).toBe(liq.costos.total)
  })

  it('un producto no se puede meter dos veces en la misma lista', async () => {
    await expect(
      api(`/api/paseos/${datos.paseo.id}/items`, {
        method: 'POST',
        body: { productoId: datos.arroz.id }
      })
    ).rejects.toMatchObject({ statusCode: 409 })
  })

  it('un paseo cancelado deja de recibir gente por el link', async () => {
    await api(`/api/paseos/${datos.paseo.id}`, { method: 'PATCH', body: { estado: 'cancelado' } })

    const publico = await $fetch<any>('/api/publico/token-de-prueba-0000000000000000')
    expect(publico.admiteRegistro).toBe(false)

    await expect(
      $fetch('/api/publico/token-de-prueba-0000000000000000/registro', {
        method: 'POST',
        body: { nombreCompleto: 'Tarde Llegó', telefono: '3009998877' }
      })
    ).rejects.toMatchObject({ statusCode: 409 })
  })
})
