/**
 * El paseo abierto, compartido entre la cabecera y todas sus pestañas.
 * La `key` fija hace que las llamadas de los distintos componentes se
 * deduplican en una sola, y que `refrescarPaseo()` las actualice todas.
 */
export function usePaseoActual() {
  const ruta = useRoute()
  const id = computed(() => Number(ruta.params.id))

  const consulta = useFetch(() => `/api/paseos/${id.value}`, {
    key: `paseo-${ruta.params.id}`,
    watch: [id]
  })

  return { paseoId: id, ...consulta }
}

export async function refrescarPaseo(id: number | string) {
  await refreshNuxtData(`paseo-${id}`)
}
