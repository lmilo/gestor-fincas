/**
 * Catalogos de fabrica: colecciones tematicas listas para usar.
 *
 * Vienen sembrados con `creadoPor` nulo, asi que los ve todo el mundo y nadie
 * los puede editar. Sirven para arrancar sin armar nada: "traer catalogo
 * completo" mete sesenta y seis productos y despues hay que quitar cuarenta.
 *
 * Los nombres de producto son los mismos de `seed-productos.ts`. Si alguno no
 * existe, la semilla lo ignora en silencio en lugar de fallar: un catalogo con
 * un producto de menos sigue sirviendo.
 */

import { eq, isNull } from 'drizzle-orm'
import type { useDb } from './client'
import { catalogoProductos, catalogos, productos } from './schema'

export interface CatalogoSemilla {
  nombre: string
  descripcion: string
  productos: string[]
}

const BASE_COCINA = [
  'Arroz',
  'Aceite',
  'Sal',
  'Condimentos',
  'Cebolla cabezona',
  'Cebolla larga',
  'Tomate',
  'Cilantro',
  'Limón',
  'Papa'
]

const DESAYUNOS = [
  'Huevos',
  'Arepas',
  'Pan',
  'Café',
  'Chocolate de mesa',
  'Panela',
  'Leche',
  'Queso campesino',
  'Mantequilla',
  'Azúcar'
]

const BEBIDAS = ['Agua', 'Gaseosa', 'Pulpa de fruta', 'Hielo']

const ASEO = [
  'Papel higiénico',
  'Bolsas de basura',
  'Servilletas',
  'Jabón para loza',
  'Esponja de loza',
  'Vasos desechables',
  'Platos desechables',
  'Repelente'
]

export const CATALOGOS_SEMILLA: CatalogoSemilla[] = [
  {
    nombre: 'Asado',
    descripcion: 'Carnes a la parrilla, con lo del fuego y las bebidas',
    productos: [
      'Carne de res para asar',
      'Pollo',
      'Cerdo',
      'Chorizo',
      'Morcilla',
      'Chicharrón',
      'Papa',
      'Yuca',
      'Mazorca',
      'Arepas',
      'Aguacate',
      'Limón',
      'Cebolla cabezona',
      'Tomate',
      'Cilantro',
      'Sal',
      'Condimentos',
      'Salsa de tomate',
      'Mayonesa',
      'Carbón',
      'Papel aluminio',
      'Encendedores',
      'Cerveza',
      'Aguardiente',
      'Hielo',
      'Gaseosa',
      'Agua'
    ]
  },
  {
    nombre: 'Sancocho',
    descripcion: 'Todo para el sancocho, con leña o estufa',
    productos: [
      'Pollo',
      'Carne de res para asar',
      'Yuca',
      'Plátano',
      'Papa',
      'Ahuyama',
      'Mazorca',
      'Zanahoria',
      'Cilantro',
      'Cebolla larga',
      'Cebolla cabezona',
      'Tomate',
      'Sal',
      'Condimentos',
      'Aceite',
      'Arroz',
      'Aguacate',
      'Limón',
      'Agua',
      'Gaseosa'
    ]
  },
  {
    nombre: 'Solo lo esencial',
    descripcion: 'Cocina básica, desayunos y bebidas. Nada de aseo ni parrilla',
    productos: [...BASE_COCINA, ...DESAYUNOS, ...BEBIDAS, 'Pollo', 'Fríjol seco', 'Pasta']
  },
  {
    nombre: 'Finca con todo puesto',
    descripcion: 'Cuando la finca ya tiene aseo y desechables: solo la comida',
    productos: [
      ...BASE_COCINA,
      ...DESAYUNOS,
      ...BEBIDAS,
      'Carne de res para asar',
      'Pollo',
      'Fríjol seco',
      'Pasta',
      'Plátano',
      'Yuca',
      'Aguacate',
      'Banano',
      'Guayaba'
    ]
  },
  {
    nombre: 'Solo aseo y desechables',
    descripcion: 'Lo que se olvida siempre y toca devolverse a comprar',
    productos: ASEO
  },
  {
    nombre: 'Solo licor',
    descripcion: 'La vaca del trago, con hielo y mezcladores',
    productos: [
      'Cerveza',
      'Aguardiente',
      'Ron',
      'Whisky',
      'Vino',
      'Hielo',
      'Soda',
      'Jugo para mezclar',
      'Limones para tragos'
    ]
  }
]

/**
 * Deja los catalogos de fabrica puestos en la base. Idempotente.
 *
 * Se llama desde la semilla y tambien al arrancar en produccion: en el plan
 * gratuito de Render no hay consola para correr un comando a mano, asi que un
 * despliegue nuevo se quedaba con la pestaña de catalogos vacia y sin forma de
 * llenarla que no fuera pasarse la cadena de conexion por fuera.
 *
 * Depende de que los productos ya esten sembrados: los catalogos los buscan por
 * nombre. Sin productos no inserta nada y no deja el catalogo a medias.
 */
export async function sembrarCatalogosDeFabrica(db: ReturnType<typeof useDb>) {
  const todos = await db.select({ id: productos.id, nombre: productos.nombre }).from(productos)
  if (!todos.length) return { nuevos: 0, faltantes: [] as string[] }

  // Un nombre puede repetirse en varios empaques —«Aguardiente» en botella y en
  // garrafa—; el catalogo de fabrica se queda con el primero, que es el del
  // empaque sembrado por defecto.
  const idPorNombre = new Map<string, number>()
  for (const p of todos) if (!idPorNombre.has(p.nombre)) idPorNombre.set(p.nombre, p.id)
  const faltantes: string[] = []
  let nuevos = 0

  for (const c of CATALOGOS_SEMILLA) {
    const [cat] = await db
      .insert(catalogos)
      .values({ nombre: c.nombre, descripcion: c.descripcion, creadoPor: null })
      .onConflictDoNothing({ target: [catalogos.nombre, catalogos.creadoPor] })
      .returning({ id: catalogos.id })

    if (!cat) continue // ya existia: no se le tocan los productos
    nuevos++

    const ids = c.productos.map((n) => idPorNombre.get(n)).filter((v): v is number => Boolean(v))
    faltantes.push(...c.productos.filter((n) => !idPorNombre.has(n)))

    if (ids.length) {
      await db
        .insert(catalogoProductos)
        .values(ids.map((productoId) => ({ catalogoId: cat.id, productoId })))
        .onConflictDoNothing()
    }
  }

  return { nuevos, faltantes: [...new Set(faltantes)] }
}

/** Cuantos catalogos de fabrica hay ya, para no hablar cuando no hay nada que decir */
export async function contarCatalogosDeFabrica(db: ReturnType<typeof useDb>) {
  const filas = await db
    .select({ id: catalogos.id })
    .from(catalogos)
    .where(isNull(catalogos.creadoPor))
  return filas.length
}
