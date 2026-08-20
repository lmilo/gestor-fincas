import { fileURLToPath } from 'node:url'
import { $fetch, fetch as fetchCrudo, setup } from '@nuxt/test-utils/e2e'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { CLAVE, CORREO, closeDb, limpiarBase, sembrarMinimo } from './entorno'

/**
 * Lo que los tests unitarios no pueden comprobar: que cada endpoint aplique de
 * verdad su guarda, y que el registro público solo pueda lo que debe poder.
 */
await setup({
  rootDir: fileURLToPath(new URL('../..', import.meta.url)),
  server: true,
  browser: false,
  nuxtConfig: {
    runtimeConfig: { databaseUrl: process.env.DATABASE_URL_TEST }
  }
})

let datos: Awaited<ReturnType<typeof sembrarMinimo>>

beforeAll(async () => {
  await limpiarBase()
  datos = await sembrarMinimo()
})

afterAll(async () => {
  await closeDb()
})

async function conSesion() {
  const r = await fetchCrudo('/api/auth/login', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: CORREO, password: CLAVE })
  })
  const cookie = r.headers.getSetCookie().join('; ')
  return (url: string, opciones: any = {}) =>
    $fetch(url, { ...opciones, headers: { ...opciones.headers, cookie } })
}

describe('autenticación', () => {
  it('rechaza una contraseña incorrecta', async () => {
    await expect(
      $fetch('/api/auth/login', { method: 'POST', body: { email: CORREO, password: 'mala' } })
    ).rejects.toMatchObject({ statusCode: 401 })
  })

  it('da el mismo mensaje para correo inexistente que para clave mala', async () => {
    // Distinguirlos le confirma a cualquiera qué correos están registrados
    const errores = await Promise.all(
      [
        { email: CORREO, password: 'mala' },
        { email: 'noexiste@gestor-fincas.local', password: 'mala' }
      ].map((body) =>
        $fetch('/api/auth/login', { method: 'POST', body }).catch((e) => e.data?.statusMessage)
      )
    )
    expect(errores[0]).toBe(errores[1])
  })

  it('acepta las credenciales buenas', async () => {
    const r = await $fetch('/api/auth/login', {
      method: 'POST',
      body: { email: CORREO, password: CLAVE }
    })
    expect(r).toEqual({ ok: true })
  })
})

describe('guardas de sesión', () => {
  const privados = [
    '/api/paseos',
    '/api/fincas',
    '/api/productos',
    '/api/tiendas'
  ]

  it.each(privados)('%s exige sesión', async (url) => {
    await expect($fetch(url)).rejects.toMatchObject({ statusCode: 401 })
  })

  it('los endpoints de un paseo también', async () => {
    await expect($fetch(`/api/paseos/${datos.paseo.id}/liquidacion`)).rejects.toMatchObject({
      statusCode: 401
    })
  })

  it('con sesión sí responden', async () => {
    const fetchAuth = await conSesion()
    const lista = await fetchAuth('/api/paseos')
    expect(Array.isArray(lista)).toBe(true)
  })
})

describe('registro público', () => {
  const token = 'token-de-prueba-0000000000000000'

  it('muestra el paseo sin pedir sesión', async () => {
    const r = await $fetch<any>(`/api/publico/${token}`)
    expect(r.nombre).toBe('Paseo de prueba')
    expect(r.admiteRegistro).toBe(true)
  })

  it('no filtra datos de los demás huéspedes ni notas internas', async () => {
    const r = await $fetch<any>(`/api/publico/${token}`)
    expect(r).not.toHaveProperty('huespedes')
    expect(r).not.toHaveProperty('notas')
    expect(r).not.toHaveProperty('tokenPublico')
  })

  it('404 con un token inventado', async () => {
    await expect($fetch('/api/publico/no-existe')).rejects.toMatchObject({ statusCode: 404 })
  })

  it('quien se anota entra pendiente, nunca confirmado', async () => {
    await $fetch(`/api/publico/${token}/registro`, {
      method: 'POST',
      body: { nombreCompleto: 'Ana Pérez', telefono: '3001112233' }
    })

    const fetchAuth = await conSesion()
    const gente = await fetchAuth(`/api/paseos/${datos.paseo.id}/huespedes`)
    expect(gente).toHaveLength(1)
    expect(gente[0].estado).toBe('pendiente')
    expect(gente[0].origenRegistro).toBe('publico')
  })

  it('un pendiente no cuenta para las cuentas', async () => {
    const fetchAuth = await conSesion()
    const liq = await fetchAuth(`/api/paseos/${datos.paseo.id}/liquidacion`)
    expect(liq.confirmados).toBe(0)
    expect(liq.lineas).toHaveLength(0)
  })

  it('rechaza el mismo teléfono dos veces, aunque venga escrito distinto', async () => {
    await expect(
      $fetch(`/api/publico/${token}/registro`, {
        method: 'POST',
        body: { nombreCompleto: 'Ana P', telefono: '300 111 22 33' }
      })
    ).rejects.toMatchObject({ statusCode: 409 })
  })

  it('exige nombre y teléfono', async () => {
    await expect(
      $fetch(`/api/publico/${token}/registro`, {
        method: 'POST',
        body: { nombreCompleto: 'Ab', telefono: '' }
      })
    ).rejects.toMatchObject({ statusCode: 400 })
  })
})
