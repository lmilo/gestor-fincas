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
