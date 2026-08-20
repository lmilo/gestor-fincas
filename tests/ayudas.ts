import type { HuespedCalculo, ItemCalculo, ProductoCalculo } from '../server/utils/calculo/tipos'

let siguienteId = 1

export function huesped(parcial: Partial<HuespedCalculo> = {}): HuespedCalculo {
  const id = parcial.id ?? siguienteId++
  return {
    id,
    nombreCompleto: `Persona ${id}`,
    estado: 'confirmado',
    tomaLicor: true,
    restriccion: 'ninguna',
    llegaPorSuCuenta: false,
    pagoRealizado: false,
    ...parcial
  }
}

export function producto(parcial: Partial<ProductoCalculo> = {}): ProductoCalculo {
  return {
    id: parcial.id ?? siguienteId++,
    nombre: 'Arroz',
    tipo: 'mercado',
    categoria: 'Granos',
    unidadMedida: 'g',
    racionPorPersonaDia: 100,
    presentacionCantidad: 500,
    presentacionNombre: 'bolsa 500 g',
    excluyeVegetarianos: false,
    ...parcial
  }
}

export function item(parcial: Partial<ItemCalculo> = {}): ItemCalculo {
  return {
    id: parcial.id ?? siguienteId++,
    producto: parcial.producto ?? producto(),
    cantidadOverride: null,
    tiendaElegidaId: null,
    comprado: false,
    precios: [],
    ...parcial
  }
}

export function precio(tiendaId: number, valor: number, capturadoEn = new Date()) {
  return { tiendaId, valor, capturadoEn, origen: 'manual' as const }
}
