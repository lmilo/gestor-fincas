import { randomBytes } from 'node:crypto'
import { and, eq, gt, isNull } from 'drizzle-orm'

/** Tokens de un solo uso para verificar el correo y para cambiar la clave. */

const VIGENCIA_HORAS = { verificacion: 24, reseteo: 1 } as const

export function tokenAleatorio(): string {
  return randomBytes(24).toString('hex')
}

export async function crearTokenCuenta(
  usuarioId: number,
  tipo: 'verificacion' | 'reseteo'
): Promise<string> {
  const db = useDb()
  const token = tokenAleatorio()
  const expiraEn = new Date(Date.now() + VIGENCIA_HORAS[tipo] * 3_600_000)

  // Los tokens viejos del mismo tipo se invalidan: pedir un enlace nuevo tiene
  // que dejar inservible al anterior, o quedan varias puertas abiertas.
  await db
    .update(tokensCuenta)
    .set({ usadoEn: new Date() })
    .where(
      and(
        eq(tokensCuenta.usuarioId, usuarioId),
        eq(tokensCuenta.tipo, tipo),
        isNull(tokensCuenta.usadoEn)
      )
    )

  await db.insert(tokensCuenta).values({ token, usuarioId, tipo, expiraEn })
  return token
}

export interface TokenValido {
  id: number
  usuarioId: number
  nombre: string
  email: string
}

/** Devuelve el token si sirve: existe, es del tipo pedido, no se uso y no caduco */
export async function leerTokenCuenta(
  token: string,
  tipo: 'verificacion' | 'reseteo'
): Promise<TokenValido | null> {
  const [fila] = await useDb()
    .select({
      id: tokensCuenta.id,
      usuarioId: usuarios.id,
      nombre: usuarios.nombre,
      email: usuarios.email
    })
    .from(tokensCuenta)
    .innerJoin(usuarios, eq(usuarios.id, tokensCuenta.usuarioId))
    .where(
      and(
        eq(tokensCuenta.token, token),
        eq(tokensCuenta.tipo, tipo),
        isNull(tokensCuenta.usadoEn),
        gt(tokensCuenta.expiraEn, new Date())
      )
    )
    .limit(1)

  return fila ?? null
}

export async function consumirTokenCuenta(id: number) {
  await useDb().update(tokensCuenta).set({ usadoEn: new Date() }).where(eq(tokensCuenta.id, id))
}

export function urlPublica(ruta: string): string {
  const base = String(useRuntimeConfig().urlPublica || '').replace(/\/$/, '')
  return `${base}${ruta}`
}
