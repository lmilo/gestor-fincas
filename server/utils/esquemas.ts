import { z } from 'zod'

/** Esquemas Zod compartidos por los endpoints. */

const ISO = /^\d{4}-\d{2}-\d{2}$/

export const fechaIso = z.string().regex(ISO, 'Usa el formato AAAA-MM-DD')

/** Pesos colombianos: enteros, nunca negativos */
export const montoPesos = z.coerce.number().int('Los pesos van sin decimales').min(0)

export const paseoCrear = z
  .object({
    nombre: z.string().trim().min(3, 'Ponle un nombre al paseo').max(140),
    fechaInicio: fechaIso,
    fechaFin: fechaIso,
    diasConsumo: z.coerce.number().int().min(1).max(60).optional(),
    notas: z.string().trim().max(2000).nullish()
  })
  .refine((d) => d.fechaFin >= d.fechaInicio, {
    message: 'La fecha de regreso no puede ser anterior a la de salida',
    path: ['fechaFin']
  })

export const paseoActualizar = z
  .object({
    nombre: z.string().trim().min(3).max(140).optional(),
    estado: z.enum(['planeando', 'confirmado', 'finalizado', 'cancelado']).optional(),
    fechaInicio: fechaIso.optional(),
    fechaFin: fechaIso.optional(),
    diasConsumo: z.coerce.number().int().min(1).max(60).optional(),
    modoTransporte: z
      .enum(['sin_transporte', 'global', 'por_vehiculo', 'por_persona'])
      .optional(),
    transporteMontoGlobal: montoPesos.optional(),
    transporteValorPersona: montoPesos.optional(),
    prorrateoLicor: z.enum(['todos', 'solo_bebedores']).optional(),
    presupuestoMercado: montoPesos.optional(),
    presupuestoLicor: montoPesos.optional(),
    presupuestoTransporte: montoPesos.optional(),
    presupuestoFinca: montoPesos.optional(),
    notas: z.string().trim().max(2000).nullish()
  })
  .refine((d) => !d.fechaInicio || !d.fechaFin || d.fechaFin >= d.fechaInicio, {
    message: 'La fecha de regreso no puede ser anterior a la de salida',
    path: ['fechaFin']
  })

/**
 * OJO con los `.default()` en esquemas de actualizacion.
 *
 * `.partial()` vuelve los campos opcionales, pero un `.default()` sigue
 * inyectandose cuando el campo no viene: un PATCH con solo `{ estado }` salia
 * de Zod con todos los demas campos en su valor de fabrica y el `.set()` los
 * pisaba. Confirmar un huesped le borraba si toma licor; editar un vehiculo le
 * borraba el gasto.
 *
 * Por eso los campos se declaran sin default, y el default vive solo en la
 * variante de creacion, que es la unica donde tiene sentido.
 */
const fincaCampos = z.object({
  nombre: z.string().trim().min(2, 'Ponle un nombre a la finca').max(140),
  ubicacion: z.string().trim().max(140).nullish(),
  capacidadPersonas: z.coerce.number().int().min(1, 'Al menos una persona').max(500),
  valor: montoPesos,
  modalidadValor: z.enum(['por_noche', 'total']),
  url: z.string().trim().url('Pega un enlace válido').nullish().or(z.literal('')),
  telefonoContacto: z.string().trim().max(40).nullish(),
  notas: z.string().trim().max(2000).nullish()
})

export const fincaCrear = fincaCampos.extend({
  modalidadValor: z.enum(['por_noche', 'total']).default('total')
})

export const fincaActualizar = fincaCampos.partial().extend({
  activa: z.boolean().optional()
})

export const candidataCrear = z.object({
  fincaId: z.coerce.number().int().positive(),
  valorNegociado: montoPesos.nullish(),
  notas: z.string().trim().max(2000).nullish()
})

export const candidataActualizar = z.object({
  estado: z.enum(['candidata', 'descartada', 'elegida', 'reservada']).optional(),
  valorNegociado: montoPesos.nullish(),
  notas: z.string().trim().max(2000).nullish()
})

const huespedCampos = z.object({
  nombreCompleto: z.string().trim().min(3, 'Escribe tu nombre completo').max(140),
  telefono: z.string().trim().min(7, 'Escribe un teléfono de contacto').max(40),
  documento: z.string().trim().max(40).nullish(),
  contactoEmergenciaNombre: z.string().trim().max(140).nullish(),
  contactoEmergenciaTelefono: z.string().trim().max(40).nullish(),
  tomaLicor: z.boolean(),
  restriccion: z.enum(['ninguna', 'vegetariano', 'vegano', 'alergia']),
  restriccionDetalle: z.string().trim().max(500).nullish(),
  llegaPorSuCuenta: z.boolean()
})

/** Lo que llena una persona desde el link publico */
export const huespedPublico = huespedCampos.extend({
  tomaLicor: z.boolean().default(true),
  restriccion: z.enum(['ninguna', 'vegetariano', 'vegano', 'alergia']).default('ninguna'),
  llegaPorSuCuenta: z.boolean().default(false)
})

/**
 * Lo que puede tocar un admin. Sin defaults: lo que no venga en el cuerpo se
 * queda como esta, y confirmar a alguien no le borra sus preferencias.
 */
export const huespedActualizar = huespedCampos.partial().extend({
  estado: z.enum(['pendiente', 'confirmado', 'rechazado']).optional(),
  pagoRealizado: z.boolean().optional(),
  notas: z.string().trim().max(2000).nullish()
})

const productoCampos = z.object({
  nombre: z.string().trim().min(2).max(140),
  tipo: z.enum(['mercado', 'licor']),
  categoria: z.string().trim().min(2).max(60),
  unidadMedida: z.enum(['g', 'ml', 'unidad']),
  racionPorPersonaDia: z.coerce.number().min(0.001, 'La ración no puede ser cero'),
  presentacionCantidad: z.coerce.number().min(0.001, 'La presentación no puede ser cero'),
  presentacionNombre: z.string().trim().min(1).max(60),
  excluyeVegetarianos: z.boolean(),
  notas: z.string().trim().max(1000).nullish()
})

export const productoCrear = productoCampos.extend({
  excluyeVegetarianos: z.boolean().default(false)
})

export const productoActualizar = productoCampos.partial().extend({
  activo: z.boolean().optional()
})

export const precioCrear = z.object({
  tiendaId: z.coerce.number().int().positive(),
  valor: montoPesos.refine((v) => v > 0, 'El precio tiene que ser mayor que cero'),
  urlOrigen: z.string().trim().max(500).nullish(),
  origen: z.enum(['scraping', 'manual']).default('manual')
})

export const itemCrear = z.object({
  productoId: z.coerce.number().int().positive(),
  cantidadOverride: z.coerce.number().min(0).nullish(),
  tiendaElegidaId: z.coerce.number().int().positive().nullish(),
  notas: z.string().trim().max(500).nullish()
})

export const itemActualizar = z.object({
  cantidadOverride: z.coerce.number().min(0).nullish(),
  tiendaElegidaId: z.coerce.number().int().positive().nullish(),
  comprado: z.boolean().optional(),
  notas: z.string().trim().max(500).nullish()
})

const vehiculoCampos = z.object({
  descripcion: z.string().trim().min(2, 'Describe el vehículo').max(140),
  conductorId: z.coerce.number().int().positive().nullish(),
  cupos: z.coerce.number().int().min(1).max(80),
  gastoTotal: montoPesos
})

export const vehiculoCrear = vehiculoCampos.extend({
  gastoTotal: montoPesos.default(0)
})

export const vehiculoActualizar = vehiculoCampos.partial()

export const pasajeros = z.object({
  huespedIds: z.array(z.coerce.number().int().positive())
})

/** Un abono es plata que entró: monto, cuándo y cómo */
export const abonoCrear = z.object({
  monto: montoPesos.refine((v) => v > 0, 'El abono tiene que ser mayor que cero'),
  fecha: fechaIso,
  metodo: z.string().trim().max(40).nullish(),
  notas: z.string().trim().max(200).nullish()
})

export const catalogoCrear = z.object({
  nombre: z.string().trim().min(2, 'Ponle un nombre al catálogo').max(80),
  descripcion: z.string().trim().max(200).nullish(),
  productoIds: z.array(z.coerce.number().int().positive()).default([])
})

export const catalogoActualizar = z.object({
  nombre: z.string().trim().min(2).max(80).optional(),
  descripcion: z.string().trim().max(200).nullish(),
  productoIds: z.array(z.coerce.number().int().positive()).optional()
})
