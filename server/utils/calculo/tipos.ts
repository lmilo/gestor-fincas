/** Formas que consume el motor de calculo. Son de solo lectura a proposito:
    ninguna funcion del motor toca lo que recibe. */

export interface HuespedCalculo {
  id: number
  nombreCompleto: string
  estado: 'pendiente' | 'confirmado' | 'rechazado'
  tomaLicor: boolean
  restriccion: 'ninguna' | 'vegetariano' | 'vegano' | 'alergia'
  llegaPorSuCuenta: boolean
  pagoRealizado: boolean
}

export interface ProductoCalculo {
  id: number
  nombre: string
  tipo: 'mercado' | 'licor'
  categoria: string
  unidadMedida: 'g' | 'ml' | 'unidad'
  racionPorPersonaDia: number
  presentacionCantidad: number
  presentacionNombre: string
  excluyeVegetarianos: boolean
}

export interface PrecioVigente {
  tiendaId: number
  valor: number
  capturadoEn: string | Date
  origen: 'scraping' | 'manual'
}

export interface ItemCalculo {
  id: number
  producto: ProductoCalculo
  cantidadOverride: number | null
  tiendaElegidaId: number | null
  comprado: boolean
  precios: PrecioVigente[]
}

export interface VehiculoCalculo {
  id: number
  descripcion: string
  gastoTotal: number
  pasajerosIds: number[]
}

export interface ParametrosPaseo {
  diasConsumo: number
  modoTransporte: 'sin_transporte' | 'global' | 'por_vehiculo' | 'por_persona'
  transporteMontoGlobal: number
  transporteValorPersona: number
  prorrateoLicor: 'todos' | 'solo_bebedores'
}
