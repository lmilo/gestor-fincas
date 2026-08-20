/**
 * Un `insert(...).returning()` siempre trae fila si no lanzo, pero el tipo dice
 * `T | undefined` porque desestructurar un array no lo garantiza. Esto lo
 * convierte en un error legible en vez de propagar el `undefined` a la respuesta.
 */
export function primeraFila<T>(filas: T[], que: string): T {
  const fila = filas[0]
  if (!fila) {
    throw errorApp(500, `No se pudo guardar ${que}`)
  }
  return fila
}
