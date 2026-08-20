/**
 * Catalogo semilla de finca colombiana.
 *
 * Las raciones son por persona y por dia, calibradas para un paseo normal de
 * fin de semana: gente que desayuna, almuerza, come y pica. Estan pensadas para
 * arrancar, no para ser exactas — todas se editan desde la interfaz.
 *
 * `presentacionCantidad` es lo que trae el empaque que se compra de verdad en
 * D1, Ara o Exito: por eso el calculo redondea a bolsas, libras y botellas y no
 * a "2 800 gramos de arroz".
 */

export interface ProductoSemilla {
  nombre: string
  tipo: 'mercado' | 'licor'
  categoria: string
  unidadMedida: 'g' | 'ml' | 'unidad'
  racionPorPersonaDia: number
  presentacionCantidad: number
  presentacionNombre: string
  excluyeVegetarianos?: boolean
}

export const PRODUCTOS_SEMILLA: ProductoSemilla[] = [
  // ── Proteínas ──
  { nombre: 'Carne de res para asar', tipo: 'mercado', categoria: 'Proteínas', unidadMedida: 'g', racionPorPersonaDia: 200, presentacionCantidad: 500, presentacionNombre: 'libra', excluyeVegetarianos: true },
  { nombre: 'Pollo', tipo: 'mercado', categoria: 'Proteínas', unidadMedida: 'g', racionPorPersonaDia: 250, presentacionCantidad: 1000, presentacionNombre: 'kilo', excluyeVegetarianos: true },
  { nombre: 'Cerdo', tipo: 'mercado', categoria: 'Proteínas', unidadMedida: 'g', racionPorPersonaDia: 150, presentacionCantidad: 500, presentacionNombre: 'libra', excluyeVegetarianos: true },
  { nombre: 'Chorizo', tipo: 'mercado', categoria: 'Proteínas', unidadMedida: 'unidad', racionPorPersonaDia: 1, presentacionCantidad: 5, presentacionNombre: 'paquete x5', excluyeVegetarianos: true },
  { nombre: 'Morcilla', tipo: 'mercado', categoria: 'Proteínas', unidadMedida: 'unidad', racionPorPersonaDia: 0.5, presentacionCantidad: 5, presentacionNombre: 'paquete x5', excluyeVegetarianos: true },
  { nombre: 'Chicharrón', tipo: 'mercado', categoria: 'Proteínas', unidadMedida: 'g', racionPorPersonaDia: 80, presentacionCantidad: 500, presentacionNombre: 'libra', excluyeVegetarianos: true },
  { nombre: 'Huevos', tipo: 'mercado', categoria: 'Proteínas', unidadMedida: 'unidad', racionPorPersonaDia: 2, presentacionCantidad: 30, presentacionNombre: 'panal x30' },
  { nombre: 'Atún en lata', tipo: 'mercado', categoria: 'Proteínas', unidadMedida: 'unidad', racionPorPersonaDia: 0.3, presentacionCantidad: 3, presentacionNombre: 'tripack', excluyeVegetarianos: true },

  // ── Granos y abarrotes ──
  { nombre: 'Arroz', tipo: 'mercado', categoria: 'Granos y abarrotes', unidadMedida: 'g', racionPorPersonaDia: 100, presentacionCantidad: 500, presentacionNombre: 'bolsa 500 g' },
  { nombre: 'Fríjol seco', tipo: 'mercado', categoria: 'Granos y abarrotes', unidadMedida: 'g', racionPorPersonaDia: 70, presentacionCantidad: 500, presentacionNombre: 'bolsa 500 g' },
  { nombre: 'Lenteja', tipo: 'mercado', categoria: 'Granos y abarrotes', unidadMedida: 'g', racionPorPersonaDia: 50, presentacionCantidad: 500, presentacionNombre: 'bolsa 500 g' },
  { nombre: 'Pasta', tipo: 'mercado', categoria: 'Granos y abarrotes', unidadMedida: 'g', racionPorPersonaDia: 80, presentacionCantidad: 500, presentacionNombre: 'bolsa 500 g' },
  { nombre: 'Aceite', tipo: 'mercado', categoria: 'Granos y abarrotes', unidadMedida: 'ml', racionPorPersonaDia: 30, presentacionCantidad: 1000, presentacionNombre: 'botella 1 L' },
  { nombre: 'Sal', tipo: 'mercado', categoria: 'Granos y abarrotes', unidadMedida: 'g', racionPorPersonaDia: 8, presentacionCantidad: 500, presentacionNombre: 'bolsa 500 g' },
  { nombre: 'Panela', tipo: 'mercado', categoria: 'Granos y abarrotes', unidadMedida: 'g', racionPorPersonaDia: 60, presentacionCantidad: 500, presentacionNombre: 'pastilla' },
  { nombre: 'Café', tipo: 'mercado', categoria: 'Granos y abarrotes', unidadMedida: 'g', racionPorPersonaDia: 15, presentacionCantidad: 500, presentacionNombre: 'bolsa 500 g' },
  { nombre: 'Chocolate de mesa', tipo: 'mercado', categoria: 'Granos y abarrotes', unidadMedida: 'g', racionPorPersonaDia: 20, presentacionCantidad: 500, presentacionNombre: 'caja 500 g' },
  { nombre: 'Azúcar', tipo: 'mercado', categoria: 'Granos y abarrotes', unidadMedida: 'g', racionPorPersonaDia: 25, presentacionCantidad: 1000, presentacionNombre: 'bolsa 1 kg' },
  { nombre: 'Harina de arepa', tipo: 'mercado', categoria: 'Granos y abarrotes', unidadMedida: 'g', racionPorPersonaDia: 60, presentacionCantidad: 1000, presentacionNombre: 'bolsa 1 kg' },
  { nombre: 'Salsa de tomate', tipo: 'mercado', categoria: 'Granos y abarrotes', unidadMedida: 'g', racionPorPersonaDia: 20, presentacionCantidad: 400, presentacionNombre: 'frasco 400 g' },
  { nombre: 'Mayonesa', tipo: 'mercado', categoria: 'Granos y abarrotes', unidadMedida: 'g', racionPorPersonaDia: 15, presentacionCantidad: 400, presentacionNombre: 'frasco 400 g' },
  { nombre: 'Condimentos', tipo: 'mercado', categoria: 'Granos y abarrotes', unidadMedida: 'g', racionPorPersonaDia: 5, presentacionCantidad: 100, presentacionNombre: 'sobre 100 g' },

  // ── Verduras y frutas ──
  { nombre: 'Papa', tipo: 'mercado', categoria: 'Verduras y frutas', unidadMedida: 'g', racionPorPersonaDia: 250, presentacionCantidad: 1000, presentacionNombre: 'kilo' },
  { nombre: 'Yuca', tipo: 'mercado', categoria: 'Verduras y frutas', unidadMedida: 'g', racionPorPersonaDia: 150, presentacionCantidad: 1000, presentacionNombre: 'kilo' },
  { nombre: 'Plátano', tipo: 'mercado', categoria: 'Verduras y frutas', unidadMedida: 'unidad', racionPorPersonaDia: 1, presentacionCantidad: 1, presentacionNombre: 'unidad' },
  { nombre: 'Cebolla cabezona', tipo: 'mercado', categoria: 'Verduras y frutas', unidadMedida: 'g', racionPorPersonaDia: 50, presentacionCantidad: 500, presentacionNombre: 'libra' },
  { nombre: 'Cebolla larga', tipo: 'mercado', categoria: 'Verduras y frutas', unidadMedida: 'g', racionPorPersonaDia: 30, presentacionCantidad: 250, presentacionNombre: 'atado' },
  { nombre: 'Tomate', tipo: 'mercado', categoria: 'Verduras y frutas', unidadMedida: 'g', racionPorPersonaDia: 90, presentacionCantidad: 500, presentacionNombre: 'libra' },
  { nombre: 'Cilantro', tipo: 'mercado', categoria: 'Verduras y frutas', unidadMedida: 'g', racionPorPersonaDia: 10, presentacionCantidad: 100, presentacionNombre: 'atado' },
  { nombre: 'Limón', tipo: 'mercado', categoria: 'Verduras y frutas', unidadMedida: 'unidad', racionPorPersonaDia: 1.5, presentacionCantidad: 10, presentacionNombre: 'bolsa x10' },
  { nombre: 'Aguacate', tipo: 'mercado', categoria: 'Verduras y frutas', unidadMedida: 'unidad', racionPorPersonaDia: 0.5, presentacionCantidad: 1, presentacionNombre: 'unidad' },
  { nombre: 'Zanahoria', tipo: 'mercado', categoria: 'Verduras y frutas', unidadMedida: 'g', racionPorPersonaDia: 50, presentacionCantidad: 500, presentacionNombre: 'libra' },
  { nombre: 'Ahuyama', tipo: 'mercado', categoria: 'Verduras y frutas', unidadMedida: 'g', racionPorPersonaDia: 60, presentacionCantidad: 1000, presentacionNombre: 'kilo' },
  { nombre: 'Mazorca', tipo: 'mercado', categoria: 'Verduras y frutas', unidadMedida: 'unidad', racionPorPersonaDia: 0.5, presentacionCantidad: 1, presentacionNombre: 'unidad' },
  { nombre: 'Guayaba', tipo: 'mercado', categoria: 'Verduras y frutas', unidadMedida: 'unidad', racionPorPersonaDia: 1, presentacionCantidad: 6, presentacionNombre: 'bolsa x6' },
  { nombre: 'Banano', tipo: 'mercado', categoria: 'Verduras y frutas', unidadMedida: 'unidad', racionPorPersonaDia: 1, presentacionCantidad: 6, presentacionNombre: 'racimo x6' },

  // ── Lácteos y panadería ──
  { nombre: 'Leche', tipo: 'mercado', categoria: 'Lácteos y panadería', unidadMedida: 'ml', racionPorPersonaDia: 250, presentacionCantidad: 1000, presentacionNombre: 'bolsa 1 L' },
  { nombre: 'Queso campesino', tipo: 'mercado', categoria: 'Lácteos y panadería', unidadMedida: 'g', racionPorPersonaDia: 60, presentacionCantidad: 500, presentacionNombre: 'bloque 500 g' },
  { nombre: 'Mantequilla', tipo: 'mercado', categoria: 'Lácteos y panadería', unidadMedida: 'g', racionPorPersonaDia: 15, presentacionCantidad: 250, presentacionNombre: 'barra 250 g' },
  { nombre: 'Arepas', tipo: 'mercado', categoria: 'Lácteos y panadería', unidadMedida: 'unidad', racionPorPersonaDia: 2, presentacionCantidad: 10, presentacionNombre: 'paquete x10' },
  { nombre: 'Pan', tipo: 'mercado', categoria: 'Lácteos y panadería', unidadMedida: 'unidad', racionPorPersonaDia: 2, presentacionCantidad: 12, presentacionNombre: 'paquete x12' },
  { nombre: 'Galletas', tipo: 'mercado', categoria: 'Lácteos y panadería', unidadMedida: 'g', racionPorPersonaDia: 40, presentacionCantidad: 300, presentacionNombre: 'paquete 300 g' },

  // ── Bebidas ──
  { nombre: 'Agua', tipo: 'mercado', categoria: 'Bebidas', unidadMedida: 'ml', racionPorPersonaDia: 1500, presentacionCantidad: 6000, presentacionNombre: 'garrafa 6 L' },
  { nombre: 'Gaseosa', tipo: 'mercado', categoria: 'Bebidas', unidadMedida: 'ml', racionPorPersonaDia: 450, presentacionCantidad: 3000, presentacionNombre: 'botella 3 L' },
  { nombre: 'Pulpa de fruta', tipo: 'mercado', categoria: 'Bebidas', unidadMedida: 'g', racionPorPersonaDia: 120, presentacionCantidad: 500, presentacionNombre: 'bolsa 500 g' },

  // ── Aseo y desechables ──
  { nombre: 'Papel higiénico', tipo: 'mercado', categoria: 'Aseo y desechables', unidadMedida: 'unidad', racionPorPersonaDia: 0.4, presentacionCantidad: 12, presentacionNombre: 'paquete x12' },
  { nombre: 'Bolsas de basura', tipo: 'mercado', categoria: 'Aseo y desechables', unidadMedida: 'unidad', racionPorPersonaDia: 0.4, presentacionCantidad: 10, presentacionNombre: 'rollo x10' },
  { nombre: 'Servilletas', tipo: 'mercado', categoria: 'Aseo y desechables', unidadMedida: 'unidad', racionPorPersonaDia: 8, presentacionCantidad: 200, presentacionNombre: 'paquete x200' },
  { nombre: 'Jabón para loza', tipo: 'mercado', categoria: 'Aseo y desechables', unidadMedida: 'g', racionPorPersonaDia: 12, presentacionCantidad: 450, presentacionNombre: 'crema 450 g' },
  { nombre: 'Esponja de loza', tipo: 'mercado', categoria: 'Aseo y desechables', unidadMedida: 'unidad', racionPorPersonaDia: 0.1, presentacionCantidad: 2, presentacionNombre: 'paquete x2' },
  { nombre: 'Vasos desechables', tipo: 'mercado', categoria: 'Aseo y desechables', unidadMedida: 'unidad', racionPorPersonaDia: 4, presentacionCantidad: 25, presentacionNombre: 'paquete x25' },
  { nombre: 'Platos desechables', tipo: 'mercado', categoria: 'Aseo y desechables', unidadMedida: 'unidad', racionPorPersonaDia: 1.5, presentacionCantidad: 25, presentacionNombre: 'paquete x25' },
  { nombre: 'Repelente', tipo: 'mercado', categoria: 'Aseo y desechables', unidadMedida: 'ml', racionPorPersonaDia: 10, presentacionCantidad: 120, presentacionNombre: 'frasco 120 ml' },

  // ── Parrilla ──
  { nombre: 'Carbón', tipo: 'mercado', categoria: 'Parrilla', unidadMedida: 'g', racionPorPersonaDia: 300, presentacionCantidad: 3000, presentacionNombre: 'bulto 3 kg' },
  { nombre: 'Papel aluminio', tipo: 'mercado', categoria: 'Parrilla', unidadMedida: 'unidad', racionPorPersonaDia: 0.05, presentacionCantidad: 1, presentacionNombre: 'rollo' },
  { nombre: 'Encendedores', tipo: 'mercado', categoria: 'Parrilla', unidadMedida: 'unidad', racionPorPersonaDia: 0.1, presentacionCantidad: 1, presentacionNombre: 'unidad' },

  // ── Licor ──
  { nombre: 'Cerveza', tipo: 'licor', categoria: 'Cerveza', unidadMedida: 'unidad', racionPorPersonaDia: 4, presentacionCantidad: 6, presentacionNombre: 'sixpack' },
  { nombre: 'Aguardiente', tipo: 'licor', categoria: 'Destilados', unidadMedida: 'ml', racionPorPersonaDia: 200, presentacionCantidad: 750, presentacionNombre: 'botella 750 ml' },
  { nombre: 'Ron', tipo: 'licor', categoria: 'Destilados', unidadMedida: 'ml', racionPorPersonaDia: 150, presentacionCantidad: 750, presentacionNombre: 'botella 750 ml' },
  { nombre: 'Whisky', tipo: 'licor', categoria: 'Destilados', unidadMedida: 'ml', racionPorPersonaDia: 80, presentacionCantidad: 750, presentacionNombre: 'botella 750 ml' },
  { nombre: 'Tequila', tipo: 'licor', categoria: 'Destilados', unidadMedida: 'ml', racionPorPersonaDia: 60, presentacionCantidad: 700, presentacionNombre: 'botella 700 ml' },
  { nombre: 'Vino', tipo: 'licor', categoria: 'Vinos', unidadMedida: 'ml', racionPorPersonaDia: 150, presentacionCantidad: 750, presentacionNombre: 'botella 750 ml' },
  { nombre: 'Hielo', tipo: 'licor', categoria: 'Mezcladores', unidadMedida: 'g', racionPorPersonaDia: 1000, presentacionCantidad: 2500, presentacionNombre: 'bolsa 2,5 kg' },
  { nombre: 'Soda', tipo: 'licor', categoria: 'Mezcladores', unidadMedida: 'ml', racionPorPersonaDia: 300, presentacionCantidad: 1500, presentacionNombre: 'botella 1,5 L' },
  { nombre: 'Jugo para mezclar', tipo: 'licor', categoria: 'Mezcladores', unidadMedida: 'ml', racionPorPersonaDia: 200, presentacionCantidad: 1000, presentacionNombre: 'caja 1 L' },
  { nombre: 'Limones para tragos', tipo: 'licor', categoria: 'Mezcladores', unidadMedida: 'unidad', racionPorPersonaDia: 1, presentacionCantidad: 10, presentacionNombre: 'bolsa x10' }
]
