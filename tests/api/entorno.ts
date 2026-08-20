import bcrypt from 'bcryptjs'
import { sql } from 'drizzle-orm'
import { closeDb, useDb } from '../../server/db/client'
import {
  fincas,
  huespedes,
  invitaciones,
  paseoColaboradores,
  paseoFincas,
  paseoItems,
  paseos,
  precios,
  productos,
  tiendas,
  tokensCuenta,
  usuarios,
  vehiculoPasajeros,
  vehiculos
} from '../../server/db/schema'

/**
 * La suite de integración corre contra `gestor_fincas_test`, no contra la base
 * de desarrollo. `DATABASE_URL_TEST` la define vitest.config.ts.
 */
process.env.DATABASE_URL = process.env.DATABASE_URL_TEST

export const CLAVE = 'Prueba2026*'
export const CORREO = 'prueba@gestor-fincas.local'

export async function limpiarBase() {
  const db = useDb()
  // TRUNCATE ... CASCADE en una sola sentencia: reinicia también las secuencias
  await db.execute(sql`
    truncate ${vehiculoPasajeros}, ${vehiculos}, ${paseoItems}, ${precios},
             ${huespedes}, ${paseoFincas}, ${invitaciones}, ${paseoColaboradores},
             ${tokensCuenta}, ${paseos}, ${fincas}, ${productos},
             ${tiendas}, ${usuarios}
    restart identity cascade
  `)
}

export async function sembrarMinimo() {
  const db = useDb()
  const passwordHash = await bcrypt.hash(CLAVE, 10)

  const [usuario] = await db
    .insert(usuarios)
    .values({ nombre: 'Prueba', email: CORREO, passwordHash, emailVerificadoEn: new Date() })
    .returning()

  const listaTiendas = await db
    .insert(tiendas)
    .values([
      { nombre: 'D1', slug: 'd1', soportaScraping: false, orden: 1 },
      { nombre: 'Ara', slug: 'ara', soportaScraping: false, orden: 2 },
      { nombre: 'Éxito', slug: 'exito', soportaScraping: true, orden: 3 }
    ])
    .returning()

  const [arroz] = await db
    .insert(productos)
    .values({
      nombre: 'Arroz',
      tipo: 'mercado',
      categoria: 'Granos',
      unidadMedida: 'g',
      racionPorPersonaDia: 100,
      presentacionCantidad: 500,
      presentacionNombre: 'bolsa 500 g'
    })
    .returning()

  const [finca] = await db
    .insert(fincas)
    .values({
      nombre: 'Finca La Palma',
      capacidadPersonas: 12,
      valor: 1200000,
      modalidadValor: 'total',
      creadoPor: usuario!.id
    })
    .returning()

  const [paseo] = await db
    .insert(paseos)
    .values({
      nombre: 'Paseo de prueba',
      tokenPublico: 'token-de-prueba-0000000000000000',
      fechaInicio: '2026-12-12',
      fechaFin: '2026-12-14',
      diasConsumo: 3,
      creadoPor: usuario!.id
    })
    .returning()

  return { usuario: usuario!, tiendas: listaTiendas, arroz: arroz!, finca: finca!, paseo: paseo! }
}

/** Una segunda cuenta, para probar que no ve lo que no es suyo */
export async function sembrarIntruso() {
  const db = useDb()
  const passwordHash = await bcrypt.hash(CLAVE, 10)
  const [intruso] = await db
    .insert(usuarios)
    .values({
      nombre: 'Intruso',
      email: 'intruso@gestor-fincas.local',
      passwordHash,
      emailVerificadoEn: new Date()
    })
    .returning()
  return intruso!
}

export const CORREO_INTRUSO = 'intruso@gestor-fincas.local'

export { closeDb, useDb }
