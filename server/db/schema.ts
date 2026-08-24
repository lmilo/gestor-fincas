import { relations, sql } from 'drizzle-orm'
import {
  boolean,
  date,
  index,
  integer,
  numeric,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
  unique,
  uniqueIndex,
  varchar
} from 'drizzle-orm/pg-core'

/* ─────────────────────────── Enumeraciones ─────────────────────────── */

export const estadoPaseoEnum = pgEnum('estado_paseo', [
  'planeando',
  'confirmado',
  'finalizado',
  'cancelado'
])

/** Los arriendos se cotizan de las dos formas; la app normaliza a total */
export const modalidadValorEnum = pgEnum('modalidad_valor', ['por_noche', 'total'])

export const estadoCandidataEnum = pgEnum('estado_candidata', [
  'candidata',
  'descartada',
  'elegida',
  'reservada'
])

export const estadoHuespedEnum = pgEnum('estado_huesped', [
  'pendiente',
  'confirmado',
  'rechazado'
])

export const restriccionEnum = pgEnum('restriccion_alimentaria', [
  'ninguna',
  'vegetariano',
  'vegano',
  'alergia'
])

export const origenRegistroEnum = pgEnum('origen_registro', ['publico', 'admin'])

export const modoTransporteEnum = pgEnum('modo_transporte', [
  'sin_transporte',
  'global',
  'por_vehiculo',
  'por_persona'
])

/** Quien paga el licor: todo el grupo, o solo quienes marcaron que toman */
export const prorrateoLicorEnum = pgEnum('prorrateo_licor', ['todos', 'solo_bebedores'])

export const tipoProductoEnum = pgEnum('tipo_producto', ['mercado', 'licor'])

export const unidadMedidaEnum = pgEnum('unidad_medida', ['g', 'ml', 'unidad'])

export const origenPrecioEnum = pgEnum('origen_precio', ['scraping', 'manual'])

/** Verificar el correo y recuperar la clave tienen la misma mecanica */
export const tipoTokenEnum = pgEnum('tipo_token', ['verificacion', 'reseteo'])

/* ───────────────────────────── Cuentas ───────────────────────────── */

export const usuarios = pgTable(
  'usuarios',
  {
    id: serial('id').primaryKey(),
    nombre: varchar('nombre', { length: 120 }).notNull(),
    email: varchar('email', { length: 160 }).notNull(),
    passwordHash: text('password_hash').notNull(),
    /** Sin verificar no hay sesion: es lo unico que evita que el registro
        abierto llene la tabla de correos inventados */
    emailVerificadoEn: timestamp('email_verificado_en', { withTimezone: true }),
    activo: boolean('activo').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
  },
  (t) => [uniqueIndex('usuarios_email_idx').on(t.email)]
)

/* ───────────────────────────── Paseos ───────────────────────────── */

export const paseos = pgTable(
  'paseos',
  {
    id: serial('id').primaryKey(),
    nombre: varchar('nombre', { length: 140 }).notNull(),
    /** Va en la URL publica /p/[token]; quien lo tenga puede autorregistrarse */
    tokenPublico: varchar('token_publico', { length: 32 }).notNull(),
    estado: estadoPaseoEnum('estado').notNull().default('planeando'),
    fechaInicio: date('fecha_inicio').notNull(),
    fechaFin: date('fecha_fin').notNull(),
    /**
     * Dias que se come en la finca. Por defecto noches + 1: quien llega el
     * sabado y se va el domingo come dos dias, no uno.
     */
    diasConsumo: integer('dias_consumo').notNull().default(2),
    modoTransporte: modoTransporteEnum('modo_transporte').notNull().default('sin_transporte'),
    /** Solo aplica en modo `global`: total del bus, chiva o flota arrendada */
    transporteMontoGlobal: integer('transporte_monto_global').notNull().default(0),
    /** Solo aplica en modo `por_persona`: valor del tiquete individual */
    transporteValorPersona: integer('transporte_valor_persona').notNull().default(0),
    prorrateoLicor: prorrateoLicorEnum('prorrateo_licor').notNull().default('solo_bebedores'),
    /**
     * Cuanto se piensa gastar en mercado y en licor, por separado.
     *
     * Van separados porque son dos bolsillos distintos: el mercado lo pone todo
     * el mundo y el licor a veces solo quienes toman. Un presupuesto unico
     * esconderia justamente eso.
     *
     * En cero significa "sin presupuesto", no "cero pesos": obligar a poner un
     * numero para poder armar la lista seria fricción sin motivo.
     */
    presupuestoMercado: integer('presupuesto_mercado').notNull().default(0),
    presupuestoLicor: integer('presupuesto_licor').notNull().default(0),
    presupuestoTransporte: integer('presupuesto_transporte').notNull().default(0),
    presupuestoFinca: integer('presupuesto_finca').notNull().default(0),
    notas: text('notas'),
    /** El dueno. Los colaboradores viven en paseo_colaboradores; el creador no,
        para que nadie pueda sacarlo de su propio paseo. */
    creadoPor: integer('creado_por')
      .notNull()
      .references(() => usuarios.id),
    /**
     * Borrado suave. Cualquier colaborador puede borrar un paseo, asi que un
     * clic accidental no puede ser definitivo: se marca y se puede restaurar.
     */
    eliminadoEn: timestamp('eliminado_en', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
  },
  (t) => [
    uniqueIndex('paseos_token_idx').on(t.tokenPublico),
    index('paseos_estado_idx').on(t.estado),
    index('paseos_creador_idx').on(t.creadoPor)
  ]
)

/**
 * Quien tiene acceso a que paseo.
 *
 * El creador NO aparece aqui: es dueno por `paseos.creado_por`. Asi la
 * salvaguarda de "al creador no se lo puede sacar" no depende de que nadie
 * borre la fila equivocada, sino de que la fila no exista.
 */
export const paseoColaboradores = pgTable(
  'paseo_colaboradores',
  {
    id: serial('id').primaryKey(),
    paseoId: integer('paseo_id')
      .notNull()
      .references(() => paseos.id, { onDelete: 'cascade' }),
    usuarioId: integer('usuario_id')
      .notNull()
      .references(() => usuarios.id, { onDelete: 'cascade' }),
    invitadoPor: integer('invitado_por').references(() => usuarios.id, {
      onDelete: 'set null'
    }),
    aceptadoEn: timestamp('aceptado_en', { withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
  },
  (t) => [
    uniqueIndex('paseo_colaboradores_par_idx').on(t.paseoId, t.usuarioId),
    index('paseo_colaboradores_usuario_idx').on(t.usuarioId)
  ]
)

/** Invitacion a colaborar en un paseo. De un solo uso y con caducidad. */
export const invitaciones = pgTable(
  'invitaciones',
  {
    id: serial('id').primaryKey(),
    token: varchar('token', { length: 64 }).notNull(),
    paseoId: integer('paseo_id')
      .notNull()
      .references(() => paseos.id, { onDelete: 'cascade' }),
    /** A quien va dirigida: permite avisar "esta invitacion es para otro correo" */
    emailDestino: varchar('email_destino', { length: 160 }).notNull(),
    creadoPor: integer('creado_por')
      .notNull()
      .references(() => usuarios.id),
    expiraEn: timestamp('expira_en', { withTimezone: true }).notNull(),
    usadoPor: integer('usado_por').references(() => usuarios.id, { onDelete: 'set null' }),
    usadoEn: timestamp('usado_en', { withTimezone: true }),
    revocadaEn: timestamp('revocada_en', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
  },
  (t) => [
    uniqueIndex('invitaciones_token_idx').on(t.token),
    index('invitaciones_paseo_idx').on(t.paseoId),
    // Una sola invitacion viva por paseo y correo: sin esto se pueden mandar
    // diez al mismo destinatario y quedan diez puertas abiertas.
    uniqueIndex('invitaciones_pendiente_idx')
      .on(t.paseoId, t.emailDestino)
      .where(sql`${t.usadoEn} is null and ${t.revocadaEn} is null`)
  ]
)

/**
 * Tokens de verificacion de correo y de reseteo de clave.
 *
 * Una sola tabla para los dos casos porque la mecanica es identica: un token
 * que caduca, se usa una vez y se descarta. Separarlas serian dos tablas iguales
 * con nombres distintos.
 */
export const tokensCuenta = pgTable(
  'tokens_cuenta',
  {
    id: serial('id').primaryKey(),
    token: varchar('token', { length: 64 }).notNull(),
    usuarioId: integer('usuario_id')
      .notNull()
      .references(() => usuarios.id, { onDelete: 'cascade' }),
    tipo: tipoTokenEnum('tipo').notNull(),
    expiraEn: timestamp('expira_en', { withTimezone: true }).notNull(),
    usadoEn: timestamp('usado_en', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
  },
  (t) => [
    uniqueIndex('tokens_cuenta_token_idx').on(t.token),
    index('tokens_cuenta_usuario_idx').on(t.usuarioId, t.tipo)
  ]
)

/* ───────────────────────────── Fincas ───────────────────────────── */

/** Catalogo global: la misma finca se puede evaluar en varios paseos */
export const fincas = pgTable('fincas', {
  id: serial('id').primaryKey(),
  /** Quien la agrego. Las fincas son privadas: se ven las propias y las que
      esten en un paseo donde uno tiene acceso. */
  creadoPor: integer('creado_por').references(() => usuarios.id, { onDelete: 'set null' }),
  nombre: varchar('nombre', { length: 140 }).notNull(),
  ubicacion: varchar('ubicacion', { length: 140 }),
  capacidadPersonas: integer('capacidad_personas').notNull(),
  valor: integer('valor').notNull(),
  modalidadValor: modalidadValorEnum('modalidad_valor').notNull().default('total'),
  url: text('url'),
  telefonoContacto: varchar('telefono_contacto', { length: 40 }),
  notas: text('notas'),
  activa: boolean('activa').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
})

/**
 * Que fincas se estan evaluando en cada paseo y en que estado va cada una.
 *
 * La finca elegida NO se guarda tambien en `paseos`: seria la misma verdad en
 * dos sitios, libre de desincronizarse. Se deriva del estado 'elegida', y el
 * indice unico parcial garantiza que no haya dos.
 */
export const paseoFincas = pgTable(
  'paseo_fincas',
  {
    id: serial('id').primaryKey(),
    paseoId: integer('paseo_id')
      .notNull()
      .references(() => paseos.id, { onDelete: 'cascade' }),
    fincaId: integer('finca_id')
      .notNull()
      .references(() => fincas.id, { onDelete: 'restrict' }),
    estado: estadoCandidataEnum('estado').notNull().default('candidata'),
    /** Lo que se negocio de verdad, cuando no coincide con el precio de lista */
    valorNegociado: integer('valor_negociado'),
    notas: text('notas'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
  },
  (t) => [
    uniqueIndex('paseo_fincas_par_idx').on(t.paseoId, t.fincaId),
    uniqueIndex('paseo_fincas_una_elegida_idx')
      .on(t.paseoId)
      .where(sql`${t.estado} = 'elegida'`)
  ]
)

/* ──────────────────────────── Huespedes ──────────────────────────── */

export const huespedes = pgTable(
  'huespedes',
  {
    id: serial('id').primaryKey(),
    paseoId: integer('paseo_id')
      .notNull()
      .references(() => paseos.id, { onDelete: 'cascade' }),
    nombreCompleto: varchar('nombre_completo', { length: 140 }).notNull(),
    telefono: varchar('telefono', { length: 40 }).notNull(),
    documento: varchar('documento', { length: 40 }),
    contactoEmergenciaNombre: varchar('contacto_emergencia_nombre', { length: 140 }),
    contactoEmergenciaTelefono: varchar('contacto_emergencia_telefono', { length: 40 }),
    /** Solo los confirmados entran en los calculos y ocupan cupo */
    estado: estadoHuespedEnum('estado').notNull().default('pendiente'),
    tomaLicor: boolean('toma_licor').notNull().default(true),
    restriccion: restriccionEnum('restriccion').notNull().default('ninguna'),
    restriccionDetalle: text('restriccion_detalle'),
    /** Se va por sus propios medios: queda fuera del cobro de transporte */
    llegaPorSuCuenta: boolean('llega_por_su_cuenta').notNull().default(false),
    pagoRealizado: boolean('pago_realizado').notNull().default(false),
    pagoMarcadoEn: timestamp('pago_marcado_en', { withTimezone: true }),
    origenRegistro: origenRegistroEnum('origen_registro').notNull().default('publico'),
    notas: text('notas'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
  },
  (t) => [
    index('huespedes_paseo_idx').on(t.paseoId),
    index('huespedes_estado_idx').on(t.paseoId, t.estado)
  ]
)

/**
 * Lo que cada huesped ha ido abonando.
 *
 * Al principio el pago era un si/no, y con un grupo que paga junto y de una vez
 * alcanzaba. En la practica la plata entra de a poco: alguien manda la mitad
 * ahora y el resto cuando cobre. Un check no puede representar eso, y sin
 * registro nadie sabe cuanto lleva puesto cada uno.
 *
 * El saldo no se guarda: se calcula como cuota menos abonos. Guardarlo seria
 * garantizar que quede viejo, porque la cuota cambia cada vez que se agrega un
 * producto o se confirma a alguien.
 *
 * `huespedes.pagoRealizado` sigue existiendo y significa otra cosa: "esta
 * cuenta esta cerrada". Lo normal es que lo marque quien cobra cuando el saldo
 * llega a cero, pero puede cerrarse antes si se perdona un resto.
 */
export const abonos = pgTable(
  'abonos',
  {
    id: serial('id').primaryKey(),
    huespedId: integer('huesped_id')
      .notNull()
      .references(() => huespedes.id, { onDelete: 'cascade' }),
    monto: integer('monto').notNull(),
    /** El dia en que entro la plata, que no siempre es el dia en que se anota */
    fecha: date('fecha').notNull(),
    metodo: varchar('metodo', { length: 40 }),
    notas: varchar('notas', { length: 200 }),
    registradoPor: integer('registrado_por').references(() => usuarios.id, {
      onDelete: 'set null'
    }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
  },
  (t) => [index('abonos_huesped_idx').on(t.huespedId)]
)

/* ─────────────────────────── Transporte ─────────────────────────── */

/** Solo se usan en modo `por_vehiculo` */
export const vehiculos = pgTable(
  'vehiculos',
  {
    id: serial('id').primaryKey(),
    paseoId: integer('paseo_id')
      .notNull()
      .references(() => paseos.id, { onDelete: 'cascade' }),
    conductorId: integer('conductor_id').references(() => huespedes.id, {
      onDelete: 'set null'
    }),
    descripcion: varchar('descripcion', { length: 140 }).notNull(),
    cupos: integer('cupos').notNull(),
    /** Gasolina + peajes del viaje completo */
    gastoTotal: integer('gasto_total').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
  },
  (t) => [index('vehiculos_paseo_idx').on(t.paseoId)]
)

export const vehiculoPasajeros = pgTable(
  'vehiculo_pasajeros',
  {
    id: serial('id').primaryKey(),
    vehiculoId: integer('vehiculo_id')
      .notNull()
      .references(() => vehiculos.id, { onDelete: 'cascade' }),
    huespedId: integer('huesped_id')
      .notNull()
      .references(() => huespedes.id, { onDelete: 'cascade' })
  },
  (t) => [
    // Un huesped pertenece a un solo paseo, asi que esto ya impide que aparezca
    // en dos carros a la vez.
    uniqueIndex('vehiculo_pasajeros_huesped_idx').on(t.huespedId),
    index('vehiculo_pasajeros_vehiculo_idx').on(t.vehiculoId)
  ]
)

/* ──────────────────────── Mercado y licor ──────────────────────── */

/** Tabla y no enum: manana puede entrar Olimpica o la tienda del pueblo */
export const tiendas = pgTable(
  'tiendas',
  {
    id: serial('id').primaryKey(),
    nombre: varchar('nombre', { length: 60 }).notNull(),
    slug: varchar('slug', { length: 40 }).notNull(),
    /** Token de color para la comparativa — ver _branding/TOKENS.md */
    color: varchar('color', { length: 40 }),
    /** true en Exito y D1, que corren sobre VTEX. false en Ara: va a mano */
    soportaScraping: boolean('soporta_scraping').notNull().default(false),
    activa: boolean('activa').notNull().default(true),
    orden: integer('orden').notNull().default(0)
  },
  (t) => [uniqueIndex('tiendas_slug_idx').on(t.slug)]
)

export const productos = pgTable(
  'productos',
  {
    id: serial('id').primaryKey(),
    nombre: varchar('nombre', { length: 140 }).notNull(),
    tipo: tipoProductoEnum('tipo').notNull(),
    categoria: varchar('categoria', { length: 60 }).notNull(),
    unidadMedida: unidadMedidaEnum('unidad_medida').notNull(),
    /** Cuanto consume una persona en un dia, en `unidadMedida` */
    racionPorPersonaDia: numeric('racion_por_persona_dia', {
      precision: 10,
      scale: 3,
      mode: 'number'
    }).notNull(),
    /** Cuanto trae la presentacion que se compra: 500 g por bolsa, 350 ml por lata */
    presentacionCantidad: numeric('presentacion_cantidad', {
      precision: 10,
      scale: 3,
      mode: 'number'
    }).notNull(),
    presentacionNombre: varchar('presentacion_nombre', { length: 60 }).notNull(),
    /** Carnes y derivados: no se cuentan para vegetarianos ni veganos */
    excluyeVegetarianos: boolean('excluye_vegetarianos').notNull().default(false),
    activo: boolean('activo').notNull().default(true),
    notas: text('notas'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
  },
  (t) => [
    /**
     * El mismo producto puede existir en varios empaques.
     *
     * «Aguardiente» en botella de 750 y en garrafa de 2000 son cosas distintas
     * de comprar, con precios distintos, y el nombre unico a secas dejaba meter
     * solo una. Para dos referencias del mismo empaque —tapa azul y tapa roja—
     * lo que cambia es el nombre, que para eso esta.
     *
     * Ojo: dos productos con el mismo nombre en la lista de un paseo suman su
     * racion dos veces. La lista lo avisa.
     */
    unique('productos_nombre_empaque_idx').on(t.nombre, t.presentacionNombre),
    index('productos_tipo_idx').on(t.tipo)
  ]
)

/**
 * Colecciones tematicas de productos: "asado", "sancocho", "sin cosas de aseo".
 *
 * Existen porque "traer el catalogo completo" mete sesenta y seis productos y
 * despues hay que quitar cuarenta a mano. Un paseo de asado no necesita lenteja
 * ni pasta, y uno a una finca con todo puesto no necesita papel higienico.
 *
 * `creadoPor` nulo son los de fabrica, que vienen sembrados y ve todo el mundo.
 * Los que crea una persona son suyos y de los paseos donde colabore, igual que
 * las fincas: una curaduria propia no tiene por que ser publica.
 */
export const catalogos = pgTable(
  'catalogos',
  {
    id: serial('id').primaryKey(),
    nombre: varchar('nombre', { length: 80 }).notNull(),
    descripcion: varchar('descripcion', { length: 200 }),
    creadoPor: integer('creado_por').references(() => usuarios.id, { onDelete: 'cascade' }),
    activo: boolean('activo').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
  },
  (t) => [
    index('catalogos_creador_idx').on(t.creadoPor),
    /**
     * Un mismo nombre puede existir una vez por persona, y una vez de fabrica.
     *
     * Va con NULLS NOT DISTINCT porque los de fabrica llevan `creadoPor` nulo, y
     * un unique corriente considera cada nulo distinto de los demas: dejaba
     * entrar seis «Asado» de fabrica y el `onConflictDoNothing` de la semilla no
     * disparaba nunca. Correr la semilla dos veces duplicaba el catalogo entero.
     */
    unique('catalogos_nombre_por_dueno_idx').on(t.nombre, t.creadoPor).nullsNotDistinct()
  ]
)

/**
 * Que productos lleva cada catalogo.
 *
 * Un catalogo puede mezclar mercado y licor —un asado lleva carne y cerveza— y
 * al aplicarlo desde una pantalla solo entra lo que corresponde a esa pantalla.
 * Separarlos en dos catalogos obligaria a mantener dos listas para una sola idea.
 */
export const catalogoProductos = pgTable(
  'catalogo_productos',
  {
    id: serial('id').primaryKey(),
    catalogoId: integer('catalogo_id')
      .notNull()
      .references(() => catalogos.id, { onDelete: 'cascade' }),
    productoId: integer('producto_id')
      .notNull()
      .references(() => productos.id, { onDelete: 'cascade' })
  },
  (t) => [
    uniqueIndex('catalogo_productos_par_idx').on(t.catalogoId, t.productoId),
    index('catalogo_productos_catalogo_idx').on(t.catalogoId)
  ]
)

/**
 * Historico de precios: cada captura crea una fila, nunca se sobreescribe.
 * El precio vigente de un producto en una tienda es su fila mas reciente, y
 * conservar el rastro permite avisar cuando un dato ya esta viejo.
 */
export const precios = pgTable(
  'precios',
  {
    id: serial('id').primaryKey(),
    productoId: integer('producto_id')
      .notNull()
      .references(() => productos.id, { onDelete: 'cascade' }),
    tiendaId: integer('tienda_id')
      .notNull()
      .references(() => tiendas.id, { onDelete: 'cascade' }),
    valor: integer('valor').notNull(),
    capturadoEn: timestamp('capturado_en', { withTimezone: true }).notNull().defaultNow(),
    origen: origenPrecioEnum('origen').notNull().default('manual'),
    /** De donde salio, cuando vino de scraping: sirve para auditar el match */
    urlOrigen: text('url_origen'),
    registradoPor: integer('registrado_por').references(() => usuarios.id, {
      onDelete: 'set null'
    }),
    /**
     * Los precios son globales, asi que cualquiera con cuenta puede capturar uno
     * malo y afectar los calculos de todos. Marcarlo como ignorado lo saca del
     * calculo sin borrar el historico ni quien lo puso.
     */
    ignorado: boolean('ignorado').notNull().default(false)
  },
  (t) => [index('precios_vigente_idx').on(t.productoId, t.tiendaId, t.capturadoEn)]
)

/**
 * Que se compra en cada paseo.
 *
 * Las cantidades NO se guardan: se derivan de los huespedes confirmados y los
 * dias, que cambian cada vez que alguien se registra. Persistirlas seria
 * garantizar que queden viejas. Solo se guarda el override manual, que es una
 * decision humana y por eso si es un hecho.
 */
export const paseoItems = pgTable(
  'paseo_items',
  {
    id: serial('id').primaryKey(),
    paseoId: integer('paseo_id')
      .notNull()
      .references(() => paseos.id, { onDelete: 'cascade' }),
    productoId: integer('producto_id')
      .notNull()
      .references(() => productos.id, { onDelete: 'cascade' }),
    /** Si esta, manda sobre lo calculado */
    cantidadOverride: numeric('cantidad_override', {
      precision: 10,
      scale: 3,
      mode: 'number'
    }),
    /** null = usar la tienda mas barata del momento */
    tiendaElegidaId: integer('tienda_elegida_id').references(() => tiendas.id, {
      onDelete: 'set null'
    }),
    comprado: boolean('comprado').notNull().default(false),
    notas: text('notas'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow()
  },
  (t) => [uniqueIndex('paseo_items_par_idx').on(t.paseoId, t.productoId)]
)

/* ──────────────────────────── Relaciones ──────────────────────────── */

export const usuariosRelations = relations(usuarios, ({ many }) => ({
  paseos: many(paseos),
  colaboraciones: many(paseoColaboradores),
  tokens: many(tokensCuenta)
}))

export const paseosRelations = relations(paseos, ({ one, many }) => ({
  creador: one(usuarios, { fields: [paseos.creadoPor], references: [usuarios.id] }),
  colaboradores: many(paseoColaboradores),
  invitaciones: many(invitaciones),
  candidatas: many(paseoFincas),
  huespedes: many(huespedes),
  vehiculos: many(vehiculos),
  items: many(paseoItems)
}))

export const paseoColaboradoresRelations = relations(paseoColaboradores, ({ one }) => ({
  paseo: one(paseos, { fields: [paseoColaboradores.paseoId], references: [paseos.id] }),
  usuario: one(usuarios, {
    fields: [paseoColaboradores.usuarioId],
    references: [usuarios.id]
  })
}))

export const invitacionesRelations = relations(invitaciones, ({ one }) => ({
  paseo: one(paseos, { fields: [invitaciones.paseoId], references: [paseos.id] })
}))

export const tokensCuentaRelations = relations(tokensCuenta, ({ one }) => ({
  usuario: one(usuarios, { fields: [tokensCuenta.usuarioId], references: [usuarios.id] })
}))

export const fincasRelations = relations(fincas, ({ one, many }) => ({
  creador: one(usuarios, { fields: [fincas.creadoPor], references: [usuarios.id] }),
  candidaturas: many(paseoFincas)
}))

export const paseoFincasRelations = relations(paseoFincas, ({ one }) => ({
  paseo: one(paseos, { fields: [paseoFincas.paseoId], references: [paseos.id] }),
  finca: one(fincas, { fields: [paseoFincas.fincaId], references: [fincas.id] })
}))

export const huespedesRelations = relations(huespedes, ({ one, many }) => ({
  paseo: one(paseos, { fields: [huespedes.paseoId], references: [paseos.id] }),
  asientos: many(vehiculoPasajeros),
  abonos: many(abonos)
}))

export const abonosRelations = relations(abonos, ({ one }) => ({
  huesped: one(huespedes, { fields: [abonos.huespedId], references: [huespedes.id] }),
  registrador: one(usuarios, { fields: [abonos.registradoPor], references: [usuarios.id] })
}))

export const vehiculosRelations = relations(vehiculos, ({ one, many }) => ({
  paseo: one(paseos, { fields: [vehiculos.paseoId], references: [paseos.id] }),
  conductor: one(huespedes, { fields: [vehiculos.conductorId], references: [huespedes.id] }),
  pasajeros: many(vehiculoPasajeros)
}))

export const vehiculoPasajerosRelations = relations(vehiculoPasajeros, ({ one }) => ({
  vehiculo: one(vehiculos, {
    fields: [vehiculoPasajeros.vehiculoId],
    references: [vehiculos.id]
  }),
  huesped: one(huespedes, {
    fields: [vehiculoPasajeros.huespedId],
    references: [huespedes.id]
  })
}))

export const tiendasRelations = relations(tiendas, ({ many }) => ({
  precios: many(precios)
}))

export const productosRelations = relations(productos, ({ many }) => ({
  precios: many(precios),
  items: many(paseoItems),
  enCatalogos: many(catalogoProductos)
}))

export const catalogosRelations = relations(catalogos, ({ one, many }) => ({
  creador: one(usuarios, { fields: [catalogos.creadoPor], references: [usuarios.id] }),
  productos: many(catalogoProductos)
}))

export const catalogoProductosRelations = relations(catalogoProductos, ({ one }) => ({
  catalogo: one(catalogos, { fields: [catalogoProductos.catalogoId], references: [catalogos.id] }),
  producto: one(productos, { fields: [catalogoProductos.productoId], references: [productos.id] })
}))

export const preciosRelations = relations(precios, ({ one }) => ({
  producto: one(productos, { fields: [precios.productoId], references: [productos.id] }),
  tienda: one(tiendas, { fields: [precios.tiendaId], references: [tiendas.id] })
}))

export const paseoItemsRelations = relations(paseoItems, ({ one }) => ({
  paseo: one(paseos, { fields: [paseoItems.paseoId], references: [paseos.id] }),
  producto: one(productos, { fields: [paseoItems.productoId], references: [productos.id] }),
  tiendaElegida: one(tiendas, {
    fields: [paseoItems.tiendaElegidaId],
    references: [tiendas.id]
  })
}))
