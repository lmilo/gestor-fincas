/**
 * Mantiene la pantalla al día con lo que hacen los demás del equipo.
 *
 * Es un refresco periódico, no WebSockets ni SSE. La razón es el hosting: en el
 * plan gratuito de Render el servicio se duerme tras 15 minutos sin tráfico y
 * cada despliegue corta las conexiones abiertas, así que una conexión
 * persistente pasaría media vida reconectándose. Un intervalo sobrevive a las
 * dos cosas sin una línea extra.
 *
 * Recibe las funciones de refresco de cada `useFetch`, no claves de caché: una
 * clave hay que adivinarla y `useFetch` sin `key` explícita genera una
 * automática, así que pasar el `refresh` es lo único que no se rompe en silencio.
 *
 * Tres cuidados que separan esto de un `setInterval` pelado:
 *
 * 1. **Solo con la pestaña visible.** Una pestaña de fondo no le sirve a nadie y
 *    gasta instancia. Al volver a ella se refresca de una, que es justo cuando
 *    la persona quiere ver lo último.
 * 2. **No pisa lo que se está escribiendo.** Con un campo a medio editar el
 *    refresco espera: escribir una cantidad y que un refresco la devuelva al
 *    valor viejo es la clase de cosa que hace desconfiar de toda la pantalla.
 * 3. **Sin solaparse.** Si una vuelta tarda más que el intervalo, la siguiente
 *    se salta en lugar de acumular peticiones.
 */
type Refrescar = () => Promise<unknown> | unknown

export function useRefrescoVivo(
  refrescos: Refrescar[],
  opciones: { segundos?: number; pausado?: () => boolean } = {}
) {
  const segundos = opciones.segundos ?? 12
  const pausado = opciones.pausado ?? (() => false)

  const activo = ref(true)
  let timer: ReturnType<typeof setInterval> | null = null
  let enVuelo = false

  async function refrescar() {
    if (!activo.value || enVuelo || pausado()) return
    if (typeof document === 'undefined' || document.visibilityState !== 'visible') return

    enVuelo = true
    try {
      await Promise.all(refrescos.map((r) => r()))
    } catch {
      // Un fallo de red no puede tumbar el intervalo: la próxima vuelta reintenta.
      // Si el servicio está dormido, la primera petición lo despierta y la
      // siguiente ya responde.
    } finally {
      enVuelo = false
    }
  }

  function alCambiarVisibilidad() {
    // Volver a la pestaña es la señal más clara de "quiero ver lo de ahora"
    if (document.visibilityState === 'visible') refrescar()
  }

  onMounted(() => {
    timer = setInterval(refrescar, segundos * 1000)
    document.addEventListener('visibilitychange', alCambiarVisibilidad)
  })

  onBeforeUnmount(() => {
    if (timer) clearInterval(timer)
    document.removeEventListener('visibilitychange', alCambiarVisibilidad)
  })

  return { activo, refrescarYa: refrescar }
}
