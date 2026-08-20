export interface CandidatoPrecio {
  tiendaId: number
  /** El nombre tal como lo devuelve la tienda, para poder juzgar si es el mismo producto */
  nombre: string
  valor: number
  url: string | null
}

export type ResultadoProveedor =
  | { estado: 'ok'; candidatos: CandidatoPrecio[] }
  /** La tienda no publica precios consultables. No es un fallo: es su situación */
  | { estado: 'no_disponible'; motivo: string }
  /** Sí se consultó y algo salió mal: red, bloqueo, formato inesperado */
  | { estado: 'error'; motivo: string }

export interface ProveedorPrecios {
  slug: string
  buscar(termino: string, tiendaId: number, opciones: OpcionesBusqueda): Promise<ResultadoProveedor>
}

export interface OpcionesBusqueda {
  timeoutMs: number
  userAgent: string
  /** Cuántos candidatos devolver como máximo por tienda */
  maximo: number
}
