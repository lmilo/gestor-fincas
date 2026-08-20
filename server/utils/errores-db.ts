/**
 * Drizzle envuelve el error de postgres-js, asi que el codigo SQL no esta en
 * `e.code` sino mas abajo en la cadena de causas. Sin desenvolverlo, una
 * violacion de unicidad sale como 500 en vez del 409 que le corresponde.
 */
export function esViolacionUnica(e: unknown): boolean {
  return codigoSql(e) === '23505'
}

export function codigoSql(e: unknown): string | null {
  let actual: any = e
  for (let salto = 0; actual && salto < 5; salto++) {
    if (typeof actual.code === 'string') return actual.code
    actual = actual.cause
  }
  return null
}
