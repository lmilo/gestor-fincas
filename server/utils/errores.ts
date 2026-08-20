import type { H3Event } from 'h3'

/**
 * Error de aplicacion con un mensaje legible para la persona.
 *
 * `statusMessage` viaja en la linea de estado de HTTP, que solo admite ASCII:
 * h3 le quita los caracteres no-ASCII y "Ese telefono ya esta anotado" llega a
 * pantalla como "Ese telfono ya est anotado". El mensaje de verdad va en el
 * cuerpo JSON, que si es UTF-8, y el cliente lo lee con `mensajeError()`.
 */
export function errorApp(statusCode: number, mensaje: string, extra?: Record<string, unknown>) {
  return createError({
    statusCode,
    // Solo para logs y para clientes que no lean el cuerpo. Sin acentos a
    // proposito: aqui se perderian de todas formas.
    statusMessage: sinAcentos(mensaje),
    data: { mensaje, ...extra }
  })
}

function sinAcentos(texto: string): string {
  return texto.normalize('NFD').replace(/[̀-ͯ]/g, '')
}
