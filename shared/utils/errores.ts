/**
 * Saca el mensaje legible de un error de la API.
 *
 * El orden importa: `data.mensaje` es el que viaja en el cuerpo JSON y conserva
 * los acentos. `statusMessage` es el de la linea de estado HTTP, que llega sin
 * ellos, y solo se usa como ultimo recurso.
 */
export function mensajeError(e: unknown, porDefecto = 'No se pudo completar la acción'): string {
  const err = e as any
  return err?.data?.data?.mensaje ?? err?.data?.mensaje ?? err?.statusMessage ?? porDefecto
}

/** Errores de validacion por campo, para pintarlos debajo de cada input */
export function camposConError(e: unknown): Record<string, string> {
  const campos = (e as any)?.data?.data?.campos
  if (!Array.isArray(campos)) return {}
  return Object.fromEntries(campos.map((c: any) => [c.campo, c.mensaje]))
}
