export default defineEventHandler(async (event) => {
  const paseoId = idDeRuta(event)
  await exigirAccesoAPaseo(event, paseoId)
  const tipo = getQuery(event).tipo === 'licor' ? 'licor' : 'mercado'

  return armarLista(paseoId, tipo)
})
