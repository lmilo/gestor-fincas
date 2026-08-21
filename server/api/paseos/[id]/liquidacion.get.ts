/**
 * Cuanto le toca a cada uno, ahora mismo.
 *
 * Nada de esto se guarda: se recalcula en cada consulta desde los huespedes
 * confirmados, la finca elegida y las listas de compra. Es lo que hace que la
 * cifra se mueva sola cuando alguien se registra.
 */
export default defineEventHandler(async (event) => {
  const paseoId = idDeRuta(event)
  await exigirAccesoAPaseo(event, paseoId)
  return liquidacionDe(paseoId)
})
