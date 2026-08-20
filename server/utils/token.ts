import { randomBytes } from 'node:crypto'

/**
 * Token del link publico de un paseo. 16 bytes en hex: suficiente para que no
 * se adivine por fuerza bruta y corto para caber comodo en un mensaje.
 */
export function tokenPublico(): string {
  return randomBytes(16).toString('hex')
}
