import { fileURLToPath } from 'node:url'
import { $fetch, fetch as fetchCrudo, setup } from '@nuxt/test-utils/e2e'
import { and, eq } from 'drizzle-orm'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { tokensCuenta, usuarios } from '../../server/db/schema'
import { CLAVE, CORREO, closeDb, limpiarBase, sembrarMinimo, useDb } from './entorno'

/**
 * Registro abierto, verificación de correo y recuperación de contraseña.
 *
 * Lo que más se prueba aquí no es que funcione, es que **no filtre**: ni el
 * registro ni la recuperación pueden servir para averiguar quién tiene cuenta.
 */
await setup({
  rootDir: fileURLToPath(new URL('../..', import.meta.url)),
  server: true,
  browser: false,
  nuxtConfig: { runtimeConfig: { databaseUrl: process.env.DATABASE_URL_TEST } }
})

beforeAll(async () => {
  await limpiarBase()
  await sembrarMinimo()
})

afterAll(async () => {
  await closeDb()
})

/** El token viaja por correo; en el test se lee de la base */
async function tokenDe(email: string, tipo: 'verificacion' | 'reseteo') {
  const db = useDb()
  const [fila] = await db
    .select({ token: tokensCuenta.token })
    .from(tokensCuenta)
    .innerJoin(usuarios, eq(usuarios.id, tokensCuenta.usuarioId))
    .where(and(eq(usuarios.email, email), eq(tokensCuenta.tipo, tipo)))
    .orderBy(tokensCuenta.id)
  return fila?.token
}

describe('registro', () => {
  const nuevo = { nombre: 'Nueva Persona', email: 'nueva@ejemplo.com', password: 'clave-larga-1' }

  it('cualquiera puede crear cuenta', async () => {
    expect(await $fetch('/api/auth/registro', { method: 'POST', body: nuevo })).toEqual({ ok: true })
  })

  it('la cuenta nace sin verificar', async () => {
    const db = useDb()
    const [u] = await db.select().from(usuarios).where(eq(usuarios.email, nuevo.email)).limit(1)
    expect(u!.emailVerificadoEn).toBeNull()
  })

  it('sin verificar no hay sesión', async () => {
    const e = await $fetch('/api/auth/login', {
      method: 'POST',
      body: { email: nuevo.email, password: nuevo.password }
    }).catch((err) => err)
    expect(e.statusCode).toBe(403)
    expect(e.data?.data?.faltaVerificar).toBe(true)
  })

  it('registrar un correo que ya existe responde igual que uno nuevo', async () => {
    // Si respondiera distinto, el formulario serviría para averiguar quién está
    // registrado aquí.
    const r = await $fetch('/api/auth/registro', {
      method: 'POST',
      body: { nombre: 'Otro', email: CORREO, password: 'clave-larga-2' }
    })
    expect(r).toEqual({ ok: true })
  })

  it('no crea una segunda cuenta con el mismo correo', async () => {
    const db = useDb()
    const filas = await db.select().from(usuarios).where(eq(usuarios.email, CORREO))
    expect(filas).toHaveLength(1)
  })

  it('exige una contraseña de al menos 8', async () => {
    await expect(
      $fetch('/api/auth/registro', {
        method: 'POST',
        body: { nombre: 'Corta', email: 'corta@ejemplo.com', password: 'abc' }
      })
    ).rejects.toMatchObject({ statusCode: 400 })
  })

  it('verificar el correo abre sesión de una vez', async () => {
    const token = await tokenDe(nuevo.email, 'verificacion')
    const r = await fetchCrudo('/api/auth/verificar', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ token })
    })
    expect(r.status).toBe(200)
    // Trae cookie de sesión: no hay que volver a escribir la clave
    expect(r.headers.getSetCookie().join()).toContain('nuxt-session')
  })

  it('el token de verificación no sirve dos veces', async () => {
    const token = await tokenDe(nuevo.email, 'verificacion')
    await expect(
      $fetch('/api/auth/verificar', { method: 'POST', body: { token } })
    ).rejects.toMatchObject({ statusCode: 410 })
  })

  it('ya verificado, entra normal', async () => {
    expect(
      await $fetch('/api/auth/login', {
        method: 'POST',
        body: { email: nuevo.email, password: nuevo.password }
      })
    ).toEqual({ ok: true })
  })
})

describe('recuperar contraseña', () => {
  it('un correo que no existe responde igual que uno que sí', async () => {
    const a = await $fetch('/api/auth/recuperar', {
      method: 'POST',
      body: { email: CORREO }
    })
    const b = await $fetch('/api/auth/recuperar', {
      method: 'POST',
      body: { email: 'nadie@ejemplo.com' }
    })
    expect(a).toEqual(b)
  })

  it('el token deja poner clave nueva y entra', async () => {
    const token = await tokenDe(CORREO, 'reseteo')
    const r = await $fetch('/api/auth/cambiar-clave', {
      method: 'POST',
      body: { token, password: 'clave-nueva-99' }
    })
    expect(r).toEqual({ ok: true })

    expect(
      await $fetch('/api/auth/login', {
        method: 'POST',
        body: { email: CORREO, password: 'clave-nueva-99' }
      })
    ).toEqual({ ok: true })
  })

  it('la clave vieja deja de servir', async () => {
    await expect(
      $fetch('/api/auth/login', { method: 'POST', body: { email: CORREO, password: CLAVE } })
    ).rejects.toMatchObject({ statusCode: 401 })
  })

  it('el token de reseteo no sirve dos veces', async () => {
    const token = await tokenDe(CORREO, 'reseteo')
    await expect(
      $fetch('/api/auth/cambiar-clave', { method: 'POST', body: { token, password: 'otra-mas-99' } })
    ).rejects.toMatchObject({ statusCode: 410 })
  })
})
