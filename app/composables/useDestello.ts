/**
 * Marca una fila como recién cambiada para que se señale una vez.
 *
 * Vive en un composable y no dentro de cada página porque el gesto tiene que
 * ser el mismo en toda la app: confirmar un huésped y marcar un pago se ven
 * igual, que es lo que hace que el vocabulario se sienta consistente.
 */
export function useDestello(ms = 460) {
  const marcados = ref(new Set<number>())

  function destellar(id: number) {
    marcados.value = new Set(marcados.value).add(id)
    setTimeout(() => {
      const copia = new Set(marcados.value)
      copia.delete(id)
      marcados.value = copia
    }, ms)
  }

  const clase = (id: number) => (marcados.value.has(id) ? 'destello' : '')

  return { destellar, clase }
}
