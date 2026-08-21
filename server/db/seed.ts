import bcrypt from 'bcryptjs'
import { and, eq, isNull, like, sql } from 'drizzle-orm'
import { closeDb, useDb } from './client'
import { CATALOGOS_SEMILLA } from './seed-catalogos'
import { PRODUCTOS_SEMILLA } from './seed-productos'
import {
  catalogoProductos,
  catalogos,
  fincas,
  paseos,
  productos,
  tiendas,
  usuarios
} from './schema'

/**
 * Semilla del proyecto. Idempotente: se puede correr las veces que haga falta
 * sin duplicar nada, y sin pisar las raciones que se hayan ajustado a mano.
 *
 * Crea UNA cuenta, no tres. El sistema pasó de ser un club de tres llaves a uno
 * donde cualquiera se registra: las otras personas llegan por el formulario de
 * registro o por una invitación, no sembradas aquí.
 */

/**
 * La clave de la cuenta sembrada.
 *
 * El valor por defecto está en el repositorio, así que cualquiera que lo lea la
 * conoce. Para desarrollo eso da igual: la base vive en tu máquina. Pero el
 * despliegue pide correr esta semilla contra la base de producción para tener el
 * catálogo, y ahí una clave pública sí importa: se pasa `SEED_PASSWORD` y la
 * cuenta queda con una que nadie más sabe.
 */
const CLAVE = process.env.SEED_PASSWORD || 'Finca2026*'
const CLAVE_ES_PUBLICA = !process.env.SEED_PASSWORD
const CUENTA = { nombre: 'Camilo', email: 'camilo@gestor-fincas.local' }

/**
 * Exito y D1 corren sobre VTEX y exponen su catalogo con precios: se consultan.
 * De Ara no hay fuente conocida, asi que sus precios van a mano.
 */
const TIENDAS = [
  { nombre: 'D1', slug: 'd1', color: 'tienda-d1', soportaScraping: true, orden: 1 },
  { nombre: 'Ara', slug: 'ara', color: 'tienda-ara', soportaScraping: false, orden: 2 },
  { nombre: 'Éxito', slug: 'exito', color: 'tienda-exito', soportaScraping: true, orden: 3 }
]

const db = useDb()

const passwordHash = await bcrypt.hash(CLAVE, 10)
await db
  .insert(usuarios)
  .values({
    ...CUENTA,
    passwordHash,
    // Sembrada ya verificada: nadie va a confirmar un @gestor-fincas.local
    emailVerificadoEn: new Date()
  })
  .onConflictDoNothing({ target: usuarios.email })

const [usuario] = await db.select().from(usuarios).where(eq(usuarios.email, CUENTA.email)).limit(1)

await db.insert(tiendas).values(TIENDAS).onConflictDoNothing({ target: tiendas.slug })

// onConflictDoNothing y no un upsert: si alguien ya ajusto la racion del arroz
// desde la interfaz, volver a sembrar no debe devolverla al valor de fabrica.
await db
  .insert(productos)
  .values(PRODUCTOS_SEMILLA)
  .onConflictDoNothing({ target: productos.nombre })

// ─── Catálogos de fábrica ───
// creadoPor nulo: los ve todo el mundo y nadie los edita. Se resuelven los
// nombres contra los productos ya sembrados; un nombre que no exista se ignora
// en lugar de romper la semilla, porque un catálogo con un producto de menos
// sigue sirviendo.
const todosLosProductos = await db
  .select({ id: productos.id, nombre: productos.nombre })
  .from(productos)
const idPorNombre = new Map(todosLosProductos.map((p) => [p.nombre, p.id]))

let catalogosNuevos = 0
for (const c of CATALOGOS_SEMILLA) {
  const [cat] = await db
    .insert(catalogos)
    .values({ nombre: c.nombre, descripcion: c.descripcion, creadoPor: null })
    .onConflictDoNothing({ target: [catalogos.nombre, catalogos.creadoPor] })
    .returning({ id: catalogos.id })

  if (!cat) continue // ya existía: no se le tocan los productos
  catalogosNuevos++

  const ids = c.productos.map((n) => idPorNombre.get(n)).filter((v): v is number => Boolean(v))
  const faltantes = c.productos.filter((n) => !idPorNombre.has(n))
  if (faltantes.length) {
    console.log(`  · "${c.nombre}": no encontré ${faltantes.join(', ')}`)
  }
  if (ids.length) {
    await db
      .insert(catalogoProductos)
      .values(ids.map((productoId) => ({ catalogoId: cat.id, productoId })))
      .onConflictDoNothing()
  }
}

if (catalogosNuevos) {
  console.log(`Sembrados ${catalogosNuevos} catálogos de fábrica.`)
}

// ─── Migración de datos que ya existían ───

/**
 * Los usuarios de antes quedaron con `email_verificado_en` en null al agregar la
 * columna, y sin verificar no hay sesión: quedaron encerrados fuera del sistema
 * siendo dueños de sus paseos. Nadie va a confirmar un `@gestor-fincas.local`,
 * así que las cuentas de desarrollo se dan por verificadas.
 */
const desbloqueadas = await db
  .update(usuarios)
  .set({ emailVerificadoEn: new Date() })
  .where(
    and(
      isNull(usuarios.emailVerificadoEn),
      like(usuarios.email, '%@gestor-fincas.local')
    )
  )
  .returning({ email: usuarios.email })

if (desbloqueadas.length) {
  console.log(`Verificadas ${desbloqueadas.length} cuentas locales que quedaron sin verificar.`)
}

// Las fincas y los paseos de antes no tenían dueño porque no había de quién ser.
// Se les asigna la primera cuenta, o quedan invisibles para todo el mundo.
if (usuario) {
  const huerfanas = await db
    .update(fincas)
    .set({ creadoPor: usuario.id })
    .where(sql`${fincas.creadoPor} is null`)
    .returning({ id: fincas.id })

  if (huerfanas.length) {
    console.log(`Adoptadas ${huerfanas.length} fincas sin dueño.`)
  }
}

const [conteoPaseos] = await db.select({ n: sql<number>`count(*)::int` }).from(paseos)

console.log(`Sembrada 1 cuenta, ${TIENDAS.length} tiendas y ${PRODUCTOS_SEMILLA.length} productos.`)
if (CLAVE_ES_PUBLICA) {
  console.log(`Entra con ${CUENTA.email} y la clave ${CLAVE}`)
  console.log(
    'Esa clave está en el repositorio. Contra una base pública, corre esto con\n' +
      '  SEED_PASSWORD="una-clave-tuya" pnpm exec tsx server/db/seed.ts'
  )
} else {
  console.log(`Entra con ${CUENTA.email} y la clave que pasaste en SEED_PASSWORD`)
}
if ((conteoPaseos?.n ?? 0) > 0) {
  console.log(`Hay ${conteoPaseos!.n} paseos en la base; sus creadores no se tocan.`)
}
await closeDb()
