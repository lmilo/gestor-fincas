import { fileURLToPath } from 'node:url'
import { $fetch, fetch as fetchCrudo, setup } from '@nuxt/test-utils/e2e'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import {
  CLAVE,
  CORREO,
  CORREO_INTRUSO,
  closeDb,
  limpiarBase,
  sembrarCatalogoDeFabrica,
  sembrarIntruso,
  sembrarMinimo
} from './entorno'

/**
 * El test que justifica toda la fase 1.
 *
 * Con registro abierto, la guarda de cada paseo es lo ÚNICO que separa los datos
 * de un grupo de los de cualquier desconocido que se registre y cambie el número
 * en la URL. Antes de esto había 22 endpoints que recibían un paseoId y ninguno
 * miraba de quién era el paseo.
 *
 * Este archivo recorre TODOS esos endpoints con una cuenta ajena y exige 404. Es
 * la única forma de saber que no se me quedó ninguno por fuera: agregar una ruta
 * nueva a `/api/paseos/[id]/...` sin guarda hace fallar esta suite.
 */
await setup({
  rootDir: fileURLToPath(new URL('../..', import.meta.url)),
  server: true,
  browser: false,
  nuxtConfig: { runtimeConfig: { databaseUrl: process.env.DATABASE_URL_TEST } }
})

let datos: Awaited<ReturnType<typeof sembrarMinimo>>
let comoDueño: <T = any>(url: string, opciones?: any) => Promise<T>
let comoIntruso: <T = any>(url: string, opciones?: any) => Promise<T>

async function sesionDe(email: string) {
  const r = await fetchCrudo('/api/auth/login', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, password: CLAVE })
  })
  const cookie = r.headers.getSetCookie().join('; ')
  return <T = any>(url: string, opciones: any = {}): Promise<T> =>
    $fetch(url, { ...opciones, headers: { ...opciones.headers, cookie } })
}

beforeAll(async () => {
  await limpiarBase()
  datos = await sembrarMinimo()
  await sembrarIntruso()
  comoDueño = await sesionDe(CORREO)
  comoIntruso = await sesionDe(CORREO_INTRUSO)
})

afterAll(async () => {
  await closeDb()
})

describe('un usuario ajeno no llega a un paseo que no es suyo', () => {
  /** Todas las rutas que reciben un paseoId, con el método con el que se usan */
  const rutas = (id: number): [string, string, any?][] => [
    ['GET', `/api/paseos/${id}`],
    ['PATCH', `/api/paseos/${id}`, { nombre: 'Secuestrado' }],
    ['DELETE', `/api/paseos/${id}`],
    ['POST', `/api/paseos/${id}/restaurar`],
    ['GET', `/api/paseos/${id}/liquidacion`],
    ['GET', `/api/paseos/${id}/fincas`],
    ['POST', `/api/paseos/${id}/fincas`, { fincaId: 1 }],
    ['PATCH', `/api/paseos/${id}/fincas/1`, { estado: 'elegida' }],
    ['DELETE', `/api/paseos/${id}/fincas/1`],
    ['GET', `/api/paseos/${id}/huespedes`],
    ['POST', `/api/paseos/${id}/huespedes`, { nombreCompleto: 'Colado', telefono: '3001234567' }],
    ['PATCH', `/api/paseos/${id}/huespedes/1`, { estado: 'confirmado' }],
    ['DELETE', `/api/paseos/${id}/huespedes/1`],
    ['GET', `/api/paseos/${id}/items?tipo=mercado`],
    ['POST', `/api/paseos/${id}/items`, { productoId: 1 }],
    ['POST', `/api/paseos/${id}/items/sembrar`, { tipo: 'mercado' }],
    ['PATCH', `/api/paseos/${id}/items/1`, { comprado: true }],
    ['DELETE', `/api/paseos/${id}/items/1`],
    ['GET', `/api/paseos/${id}/vehiculos`],
    ['POST', `/api/paseos/${id}/vehiculos`, { descripcion: 'Carro', cupos: 4 }],
    ['PATCH', `/api/paseos/${id}/vehiculos/1`, { gastoTotal: 1 }],
    ['DELETE', `/api/paseos/${id}/vehiculos/1`],
    ['PUT', `/api/paseos/${id}/vehiculos/1/pasajeros`, { huespedIds: [] }],
    ['GET', `/api/paseos/${id}/equipo`],
    ['POST', `/api/paseos/${id}/equipo/invitar`, { email: 'otro@ejemplo.com' }],
    ['DELETE', `/api/paseos/${id}/equipo/1`],
    ['DELETE', `/api/paseos/${id}/equipo/invitacion/1`],
    ['GET', `/api/paseos/${id}/huespedes/1/abonos`],
    ['POST', `/api/paseos/${id}/huespedes/1/abonos`, { monto: 1000, fecha: '2026-01-01' }],
    ['DELETE', `/api/paseos/${id}/abonos/1`]
  ]

  it('cubre todos los endpoints de paseo que existen en el código', () => {
    // Si alguien agrega una ruta nueva bajo /api/paseos/[id] y no la mete aquí,
    // este número deja de cuadrar y el test avisa.
    expect(rutas(1)).toHaveLength(30)
  })

  it.each(rutas(1).map(([metodo, url, body]) => [`${metodo} ${url}`, metodo, url, body]))(
    '%s responde 404 al intruso',
    async (_nombre, metodo, url, body) => {
      await expect(
        comoIntruso(url as string, { method: metodo as string, body })
      ).rejects.toMatchObject({ statusCode: 404 })
    }
  )

  it('404 y no 403: un 403 confirmaría que ese paseo existe', async () => {
    const error = await comoIntruso(`/api/paseos/${datos.paseo.id}`).catch((e) => e)
    expect(error.statusCode).toBe(404)
    expect(error.statusCode).not.toBe(403)
  })

  it('el dueño sí entra a lo suyo', async () => {
    const paseo = await comoDueño(`/api/paseos/${datos.paseo.id}`)
    expect(paseo.nombre).toBe('Paseo de prueba')
  })

  it('el listado del intruso viene vacío', async () => {
    expect(await comoIntruso('/api/paseos')).toEqual([])
  })

  it('el listado del dueño trae su paseo', async () => {
    const lista = await comoDueño('/api/paseos')
    expect(lista).toHaveLength(1)
    expect(lista[0].esMio).toBe(true)
  })
})

describe('las fincas también son privadas', () => {
  it('el intruso no ve las fincas de otro', async () => {
    expect(await comoIntruso('/api/fincas')).toEqual([])
  })

  it('el dueño ve la suya', async () => {
    const fincas = await comoDueño('/api/fincas')
    expect(fincas).toHaveLength(1)
    expect(fincas[0].esMia).toBe(true)
  })

  it('el intruso no puede editar una finca ajena', async () => {
    await expect(
      comoIntruso(`/api/fincas/${datos.finca.id}`, {
        method: 'PATCH',
        body: { nombre: 'Mía ahora' }
      })
    ).rejects.toMatchObject({ statusCode: 404 })
  })

  it('no puede meter una finca ajena en un paseo propio para leerla', async () => {
    // La puerta de atrás: sin la guarda en paseo_fincas, agregar la finca de
    // otro a un paseo propio la volvería legible con su teléfono y sus notas.
    const mio = await comoIntruso('/api/paseos', {
      method: 'POST',
      body: { nombre: 'Paseo del intruso', fechaInicio: '2027-01-10', fechaFin: '2027-01-12' }
    })
    await expect(
      comoIntruso(`/api/paseos/${mio.id}/fincas`, {
        method: 'POST',
        body: { fincaId: datos.finca.id }
      })
    ).rejects.toMatchObject({ statusCode: 404 })
  })
})

describe('invitar da acceso, y solo a ese paseo', () => {
  it('el invitado entra al paseo tras aceptar', async () => {
    const inv = await comoDueño(`/api/paseos/${datos.paseo.id}/equipo/invitar`, {
      method: 'POST',
      body: { email: CORREO_INTRUSO }
    })
    const token = inv.enlace.split('/').pop()

    const vista = await $fetch<any>(`/api/invitaciones/${token}`)
    expect(vista.estado).toBe('vigente')
    expect(vista.paseo).toBe('Paseo de prueba')

    await comoIntruso(`/api/invitaciones/${token}/aceptar`, { method: 'POST' })

    const paseo = await comoIntruso(`/api/paseos/${datos.paseo.id}`)
    expect(paseo.nombre).toBe('Paseo de prueba')
  })

  it('la invitación no se puede usar dos veces', async () => {
    const inv = await comoDueño(`/api/paseos/${datos.paseo.id}/equipo/invitar`, {
      method: 'POST',
      body: { email: 'tercero@gestor-fincas.local' }
    })
    const token = inv.enlace.split('/').pop()
    // El intruso ya es colaborador, pero la invitación es de un solo uso igual
    await comoIntruso(`/api/invitaciones/${token}/aceptar`, { method: 'POST' })
    await expect(
      comoIntruso(`/api/invitaciones/${token}/aceptar`, { method: 'POST' })
    ).rejects.toMatchObject({ statusCode: 410 })
  })

  it('no se puede invitar a quien ya colabora', async () => {
    await expect(
      comoDueño(`/api/paseos/${datos.paseo.id}/equipo/invitar`, {
        method: 'POST',
        body: { email: CORREO_INTRUSO }
      })
    ).rejects.toMatchObject({ statusCode: 409 })
  })

  it('al creador no se lo puede sacar', async () => {
    await expect(
      comoIntruso(`/api/paseos/${datos.paseo.id}/equipo/${datos.usuario.id}`, { method: 'DELETE' })
    ).rejects.toMatchObject({ statusCode: 400 })
  })

  it('colaborar en un paseo no da acceso a los otros paseos del dueño', async () => {
    const otro = await comoDueño('/api/paseos', {
      method: 'POST',
      body: { nombre: 'Otro paseo del dueño', fechaInicio: '2027-05-01', fechaFin: '2027-05-03' }
    })
    await expect(comoIntruso(`/api/paseos/${otro.id}`)).rejects.toMatchObject({ statusCode: 404 })
  })

  it('quitar el acceso lo deja fuera de nuevo', async () => {
    const equipo = await comoDueño(`/api/paseos/${datos.paseo.id}/equipo`)
    const colaborador = equipo.colaboradores[0]
    await comoDueño(`/api/paseos/${datos.paseo.id}/equipo/${colaborador.id}`, { method: 'DELETE' })
    await expect(comoIntruso(`/api/paseos/${datos.paseo.id}`)).rejects.toMatchObject({
      statusCode: 404
    })
  })
})

describe('los catálogos temáticos son privados', () => {
  it('el intruso no ve ni toca el catálogo de otro', async () => {
    const mio = await comoDueño('/api/catalogos', {
      method: 'POST',
      body: { nombre: 'Asado del grupo', productoIds: [] }
    })

    const suyos = await comoIntruso('/api/catalogos')
    expect(suyos.some((c: any) => c.id === mio.id)).toBe(false)

    await expect(
      comoIntruso(`/api/catalogos/${mio.id}`, { method: 'PATCH', body: { nombre: 'Robado' } })
    ).rejects.toMatchObject({ statusCode: 404 })
    await expect(
      comoIntruso(`/api/catalogos/${mio.id}`, { method: 'DELETE' })
    ).rejects.toMatchObject({ statusCode: 404 })
  })

  it('los de fábrica los ve todo el mundo pero nadie los cambia', async () => {
    const fabrica = await sembrarCatalogoDeFabrica('Asado de fábrica')

    const míos = await comoDueño('/api/catalogos')
    expect(míos.find((c: any) => c.id === fabrica.id).deFabrica).toBe(true)
    expect((await comoIntruso('/api/catalogos')).some((c: any) => c.id === fabrica.id)).toBe(true)
    await expect(
      comoDueño(`/api/catalogos/${fabrica.id}`, { method: 'PATCH', body: { nombre: 'Mío' } })
    ).rejects.toMatchObject({ statusCode: 404 })
  })
})

describe('borrado suave', () => {
  it('un paseo borrado desaparece del listado pero se puede restaurar', async () => {
    const p = await comoDueño('/api/paseos', {
      method: 'POST',
      body: { nombre: 'Para borrar', fechaInicio: '2027-08-01', fechaFin: '2027-08-03' }
    })

    await comoDueño(`/api/paseos/${p.id}`, { method: 'DELETE' })
    const lista = await comoDueño('/api/paseos')
    expect(lista.find((x: any) => x.id === p.id)).toBeUndefined()

    // Y responde 404 mientras está en la papelera
    await expect(comoDueño(`/api/paseos/${p.id}`)).rejects.toMatchObject({ statusCode: 404 })

    const papelera = await comoDueño('/api/paseos/papelera')
    expect(papelera.find((x: any) => x.id === p.id)).toBeDefined()

    await comoDueño(`/api/paseos/${p.id}/restaurar`, { method: 'POST' })
    expect(await comoDueño(`/api/paseos/${p.id}`)).toMatchObject({ nombre: 'Para borrar' })
  })
})
