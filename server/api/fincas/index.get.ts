import { and, asc, eq, exists, isNull, or, sql } from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'

/**
 * Las fincas que este usuario puede ver: las que agrego y las que estan en un
 * paseo donde tiene acceso.
 *
 * Con registro abierto un catalogo global significaria que cualquier
 * desconocido con cuenta ve las fincas de los demas con su telefono y sus
 * notas. Y la puerta de atras seria peor: agregar una finca ajena a un paseo
 * propio para leerle los datos.
 */
export default defineEventHandler(async (event) => {
  const usuario = await exigirSesion(event)
  const soloActivas = getQuery(event).activas !== 'false'
  const db = useDb()

  const colab = alias(paseoColaboradores, 'colab')

  // Las fincas que aparecen en algun paseo al que llego
  const enMisPaseos = db
    .select({ uno: sql`1` })
    .from(paseoFincas)
    .innerJoin(paseos, eq(paseos.id, paseoFincas.paseoId))
    .leftJoin(colab, and(eq(colab.paseoId, paseos.id), eq(colab.usuarioId, usuario.id)))
    .where(
      and(
        eq(paseoFincas.fincaId, fincas.id),
        isNull(paseos.eliminadoEn),
        or(eq(paseos.creadoPor, usuario.id), eq(colab.usuarioId, usuario.id))
      )
    )

  const condiciones = [or(eq(fincas.creadoPor, usuario.id), exists(enMisPaseos))]
  if (soloActivas) condiciones.push(eq(fincas.activa, true))

  return db
    .select({
      id: fincas.id,
      nombre: fincas.nombre,
      ubicacion: fincas.ubicacion,
      capacidadPersonas: fincas.capacidadPersonas,
      valor: fincas.valor,
      modalidadValor: fincas.modalidadValor,
      url: fincas.url,
      telefonoContacto: fincas.telefonoContacto,
      notas: fincas.notas,
      activa: fincas.activa,
      creadoPor: fincas.creadoPor,
      esMia: sql<boolean>`${fincas.creadoPor} = ${usuario.id}`,
      createdAt: fincas.createdAt
    })
    .from(fincas)
    .where(and(...condiciones))
    .orderBy(asc(fincas.nombre))
})
