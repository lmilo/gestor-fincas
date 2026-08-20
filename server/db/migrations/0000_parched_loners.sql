CREATE TYPE "public"."estado_candidata" AS ENUM('candidata', 'descartada', 'elegida', 'reservada');--> statement-breakpoint
CREATE TYPE "public"."estado_huesped" AS ENUM('pendiente', 'confirmado', 'rechazado');--> statement-breakpoint
CREATE TYPE "public"."estado_paseo" AS ENUM('planeando', 'confirmado', 'finalizado', 'cancelado');--> statement-breakpoint
CREATE TYPE "public"."modalidad_valor" AS ENUM('por_noche', 'total');--> statement-breakpoint
CREATE TYPE "public"."modo_transporte" AS ENUM('sin_transporte', 'global', 'por_vehiculo', 'por_persona');--> statement-breakpoint
CREATE TYPE "public"."origen_precio" AS ENUM('scraping', 'manual');--> statement-breakpoint
CREATE TYPE "public"."origen_registro" AS ENUM('publico', 'admin');--> statement-breakpoint
CREATE TYPE "public"."prorrateo_licor" AS ENUM('todos', 'solo_bebedores');--> statement-breakpoint
CREATE TYPE "public"."restriccion_alimentaria" AS ENUM('ninguna', 'vegetariano', 'vegano', 'alergia');--> statement-breakpoint
CREATE TYPE "public"."tipo_producto" AS ENUM('mercado', 'licor');--> statement-breakpoint
CREATE TYPE "public"."unidad_medida" AS ENUM('g', 'ml', 'unidad');--> statement-breakpoint
CREATE TABLE "fincas" (
	"id" serial PRIMARY KEY NOT NULL,
	"nombre" varchar(140) NOT NULL,
	"ubicacion" varchar(140),
	"capacidad_personas" integer NOT NULL,
	"valor" integer NOT NULL,
	"modalidad_valor" "modalidad_valor" DEFAULT 'total' NOT NULL,
	"url" text,
	"telefono_contacto" varchar(40),
	"notas" text,
	"activa" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "huespedes" (
	"id" serial PRIMARY KEY NOT NULL,
	"paseo_id" integer NOT NULL,
	"nombre_completo" varchar(140) NOT NULL,
	"telefono" varchar(40) NOT NULL,
	"documento" varchar(40),
	"contacto_emergencia_nombre" varchar(140),
	"contacto_emergencia_telefono" varchar(40),
	"estado" "estado_huesped" DEFAULT 'pendiente' NOT NULL,
	"toma_licor" boolean DEFAULT true NOT NULL,
	"restriccion" "restriccion_alimentaria" DEFAULT 'ninguna' NOT NULL,
	"restriccion_detalle" text,
	"llega_por_su_cuenta" boolean DEFAULT false NOT NULL,
	"pago_realizado" boolean DEFAULT false NOT NULL,
	"pago_marcado_en" timestamp with time zone,
	"origen_registro" "origen_registro" DEFAULT 'publico' NOT NULL,
	"notas" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "paseo_fincas" (
	"id" serial PRIMARY KEY NOT NULL,
	"paseo_id" integer NOT NULL,
	"finca_id" integer NOT NULL,
	"estado" "estado_candidata" DEFAULT 'candidata' NOT NULL,
	"valor_negociado" integer,
	"notas" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "paseo_items" (
	"id" serial PRIMARY KEY NOT NULL,
	"paseo_id" integer NOT NULL,
	"producto_id" integer NOT NULL,
	"cantidad_override" numeric(10, 3),
	"tienda_elegida_id" integer,
	"comprado" boolean DEFAULT false NOT NULL,
	"notas" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "paseos" (
	"id" serial PRIMARY KEY NOT NULL,
	"nombre" varchar(140) NOT NULL,
	"token_publico" varchar(32) NOT NULL,
	"estado" "estado_paseo" DEFAULT 'planeando' NOT NULL,
	"fecha_inicio" date NOT NULL,
	"fecha_fin" date NOT NULL,
	"dias_consumo" integer DEFAULT 2 NOT NULL,
	"modo_transporte" "modo_transporte" DEFAULT 'sin_transporte' NOT NULL,
	"transporte_monto_global" integer DEFAULT 0 NOT NULL,
	"transporte_valor_persona" integer DEFAULT 0 NOT NULL,
	"prorrateo_licor" "prorrateo_licor" DEFAULT 'solo_bebedores' NOT NULL,
	"notas" text,
	"creado_por" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "precios" (
	"id" serial PRIMARY KEY NOT NULL,
	"producto_id" integer NOT NULL,
	"tienda_id" integer NOT NULL,
	"valor" integer NOT NULL,
	"capturado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"origen" "origen_precio" DEFAULT 'manual' NOT NULL,
	"url_origen" text,
	"registrado_por" integer
);
--> statement-breakpoint
CREATE TABLE "productos" (
	"id" serial PRIMARY KEY NOT NULL,
	"nombre" varchar(140) NOT NULL,
	"tipo" "tipo_producto" NOT NULL,
	"categoria" varchar(60) NOT NULL,
	"unidad_medida" "unidad_medida" NOT NULL,
	"racion_por_persona_dia" numeric(10, 3) NOT NULL,
	"presentacion_cantidad" numeric(10, 3) NOT NULL,
	"presentacion_nombre" varchar(60) NOT NULL,
	"excluye_vegetarianos" boolean DEFAULT false NOT NULL,
	"activo" boolean DEFAULT true NOT NULL,
	"notas" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tiendas" (
	"id" serial PRIMARY KEY NOT NULL,
	"nombre" varchar(60) NOT NULL,
	"slug" varchar(40) NOT NULL,
	"color" varchar(40),
	"soporta_scraping" boolean DEFAULT false NOT NULL,
	"activa" boolean DEFAULT true NOT NULL,
	"orden" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "usuarios" (
	"id" serial PRIMARY KEY NOT NULL,
	"nombre" varchar(120) NOT NULL,
	"email" varchar(160) NOT NULL,
	"password_hash" text NOT NULL,
	"activo" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "vehiculo_pasajeros" (
	"id" serial PRIMARY KEY NOT NULL,
	"vehiculo_id" integer NOT NULL,
	"huesped_id" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "vehiculos" (
	"id" serial PRIMARY KEY NOT NULL,
	"paseo_id" integer NOT NULL,
	"conductor_id" integer,
	"descripcion" varchar(140) NOT NULL,
	"cupos" integer NOT NULL,
	"gasto_total" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "huespedes" ADD CONSTRAINT "huespedes_paseo_id_paseos_id_fk" FOREIGN KEY ("paseo_id") REFERENCES "public"."paseos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "paseo_fincas" ADD CONSTRAINT "paseo_fincas_paseo_id_paseos_id_fk" FOREIGN KEY ("paseo_id") REFERENCES "public"."paseos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "paseo_fincas" ADD CONSTRAINT "paseo_fincas_finca_id_fincas_id_fk" FOREIGN KEY ("finca_id") REFERENCES "public"."fincas"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "paseo_items" ADD CONSTRAINT "paseo_items_paseo_id_paseos_id_fk" FOREIGN KEY ("paseo_id") REFERENCES "public"."paseos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "paseo_items" ADD CONSTRAINT "paseo_items_producto_id_productos_id_fk" FOREIGN KEY ("producto_id") REFERENCES "public"."productos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "paseo_items" ADD CONSTRAINT "paseo_items_tienda_elegida_id_tiendas_id_fk" FOREIGN KEY ("tienda_elegida_id") REFERENCES "public"."tiendas"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "paseos" ADD CONSTRAINT "paseos_creado_por_usuarios_id_fk" FOREIGN KEY ("creado_por") REFERENCES "public"."usuarios"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "precios" ADD CONSTRAINT "precios_producto_id_productos_id_fk" FOREIGN KEY ("producto_id") REFERENCES "public"."productos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "precios" ADD CONSTRAINT "precios_tienda_id_tiendas_id_fk" FOREIGN KEY ("tienda_id") REFERENCES "public"."tiendas"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "precios" ADD CONSTRAINT "precios_registrado_por_usuarios_id_fk" FOREIGN KEY ("registrado_por") REFERENCES "public"."usuarios"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vehiculo_pasajeros" ADD CONSTRAINT "vehiculo_pasajeros_vehiculo_id_vehiculos_id_fk" FOREIGN KEY ("vehiculo_id") REFERENCES "public"."vehiculos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vehiculo_pasajeros" ADD CONSTRAINT "vehiculo_pasajeros_huesped_id_huespedes_id_fk" FOREIGN KEY ("huesped_id") REFERENCES "public"."huespedes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vehiculos" ADD CONSTRAINT "vehiculos_paseo_id_paseos_id_fk" FOREIGN KEY ("paseo_id") REFERENCES "public"."paseos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vehiculos" ADD CONSTRAINT "vehiculos_conductor_id_huespedes_id_fk" FOREIGN KEY ("conductor_id") REFERENCES "public"."huespedes"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "huespedes_paseo_idx" ON "huespedes" USING btree ("paseo_id");--> statement-breakpoint
CREATE INDEX "huespedes_estado_idx" ON "huespedes" USING btree ("paseo_id","estado");--> statement-breakpoint
CREATE UNIQUE INDEX "paseo_fincas_par_idx" ON "paseo_fincas" USING btree ("paseo_id","finca_id");--> statement-breakpoint
CREATE UNIQUE INDEX "paseo_fincas_una_elegida_idx" ON "paseo_fincas" USING btree ("paseo_id") WHERE "paseo_fincas"."estado" = 'elegida';--> statement-breakpoint
CREATE UNIQUE INDEX "paseo_items_par_idx" ON "paseo_items" USING btree ("paseo_id","producto_id");--> statement-breakpoint
CREATE UNIQUE INDEX "paseos_token_idx" ON "paseos" USING btree ("token_publico");--> statement-breakpoint
CREATE INDEX "paseos_estado_idx" ON "paseos" USING btree ("estado");--> statement-breakpoint
CREATE INDEX "precios_vigente_idx" ON "precios" USING btree ("producto_id","tienda_id","capturado_en");--> statement-breakpoint
CREATE UNIQUE INDEX "productos_nombre_idx" ON "productos" USING btree ("nombre");--> statement-breakpoint
CREATE INDEX "productos_tipo_idx" ON "productos" USING btree ("tipo");--> statement-breakpoint
CREATE UNIQUE INDEX "tiendas_slug_idx" ON "tiendas" USING btree ("slug");--> statement-breakpoint
CREATE UNIQUE INDEX "usuarios_email_idx" ON "usuarios" USING btree ("email");--> statement-breakpoint
CREATE UNIQUE INDEX "vehiculo_pasajeros_huesped_idx" ON "vehiculo_pasajeros" USING btree ("huesped_id");--> statement-breakpoint
CREATE INDEX "vehiculo_pasajeros_vehiculo_idx" ON "vehiculo_pasajeros" USING btree ("vehiculo_id");--> statement-breakpoint
CREATE INDEX "vehiculos_paseo_idx" ON "vehiculos" USING btree ("paseo_id");