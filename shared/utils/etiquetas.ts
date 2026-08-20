/** Como se nombra cada estado en pantalla. Ver _branding/BRAND.md, seccion Voz. */

export const ESTADO_PASEO = {
  planeando: 'Planeando',
  confirmado: 'Confirmado',
  finalizado: 'Finalizado',
  cancelado: 'Cancelado'
} as const

export const ESTADO_CANDIDATA = {
  candidata: 'Candidata',
  descartada: 'Descartada',
  elegida: 'Elegida',
  reservada: 'Reservada'
} as const

export const ESTADO_HUESPED = {
  pendiente: 'Pendiente',
  confirmado: 'Confirmado',
  rechazado: 'Rechazado'
} as const

export const RESTRICCION = {
  ninguna: 'Sin restricción',
  vegetariano: 'Vegetariano',
  vegano: 'Vegano',
  alergia: 'Alergia'
} as const

export const MODO_TRANSPORTE = {
  sin_transporte: 'Sin transporte',
  global: 'Monto global repartido',
  por_vehiculo: 'Por vehículo',
  por_persona: 'Valor fijo por persona'
} as const

export const PRORRATEO_LICOR = {
  todos: 'Entre todos',
  solo_bebedores: 'Solo entre quienes toman'
} as const

export const MODALIDAD_VALOR = {
  por_noche: 'Por noche',
  total: 'Total del paseo'
} as const

/** Tono visual de cada estado — se traduce a tokens en el componente Insignia */
export type Tono = 'neutro' | 'primario' | 'exito' | 'atencion' | 'peligro'

export const TONO_PASEO: Record<string, Tono> = {
  planeando: 'atencion',
  confirmado: 'primario',
  finalizado: 'neutro',
  cancelado: 'peligro'
}

export const TONO_CANDIDATA: Record<string, Tono> = {
  candidata: 'neutro',
  descartada: 'peligro',
  elegida: 'primario',
  reservada: 'exito'
}

export const TONO_HUESPED: Record<string, Tono> = {
  pendiente: 'atencion',
  confirmado: 'exito',
  rechazado: 'peligro'
}
