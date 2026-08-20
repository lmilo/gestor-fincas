import type { H3Event } from 'h3'

/**
 * Freno de fuerza bruta por IP, en memoria.
 *
 * Con registro abierto y sin esto, un script crea mil cuentas o prueba mil
 * claves en un minuto. No pretende ser una defensa seria: es el minimo para que
 * un abuso casual no salga gratis.
 *
 * En memoria a proposito. Guardarlo en Postgres seria una escritura por intento
 * de login, y esto corre en un solo proceso: si algun dia hay varias instancias,
 * el sitio donde cambiarlo es este archivo y nada mas.
 */

interface Ventana {
  intentos: number
  desde: number
}

const LIMITES = {
  // Crear cuentas es lo mas caro: manda correo y escribe usuario
  registro: { max: 5, ventanaMs: 15 * 60_000 },
  // Adivinar claves
  login: { max: 10, ventanaMs: 15 * 60_000 },
  // Pedir enlaces por correo
  correo: { max: 5, ventanaMs: 15 * 60_000 }
} as const

export type TipoFreno = keyof typeof LIMITES

const registros = new Map<string, Ventana>()

/** Se limpia al vuelo: sin esto el mapa crece para siempre en un proceso largo */
function limpiar(ahora: number) {
  if (registros.size < 5_000) return
  for (const [clave, v] of registros) {
    if (ahora - v.desde > 60 * 60_000) registros.delete(clave)
  }
}

export async function frenarAbuso(event: H3Event, tipo: TipoFreno) {
  const { max, ventanaMs } = LIMITES[tipo]
  const ip = obtenerIp(event)
  const clave = `${tipo}:${ip}`
  const ahora = Date.now()

  limpiar(ahora)

  const actual = registros.get(clave)
  if (!actual || ahora - actual.desde > ventanaMs) {
    registros.set(clave, { intentos: 1, desde: ahora })
    return
  }

  actual.intentos++
  if (actual.intentos > max) {
    const minutos = Math.ceil((ventanaMs - (ahora - actual.desde)) / 60_000)
    throw errorApp(429, `Demasiados intentos. Espera ${minutos} minutos y vuelve a probar.`)
  }
}

/** El contador se reinicia cuando la accion sale bien: solo se penaliza el fallo */
export function olvidarIntentos(event: H3Event, tipo: TipoFreno) {
  registros.delete(`${tipo}:${obtenerIp(event)}`)
}

function obtenerIp(event: H3Event): string {
  // Detras de un proxy (Render, Vercel) la IP real viene en la cabecera; el
  // socket diria siempre la del proxy y el freno seria global para todo el mundo.
  const reenviada = getRequestHeader(event, 'x-forwarded-for')
  if (reenviada) return reenviada.split(',')[0]!.trim()
  return getRequestIP(event) ?? 'desconocida'
}
