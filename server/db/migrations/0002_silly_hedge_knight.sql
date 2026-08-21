CREATE TABLE "abonos" (
	"id" serial PRIMARY KEY NOT NULL,
	"huesped_id" integer NOT NULL,
	"monto" integer NOT NULL,
	"fecha" date NOT NULL,
	"metodo" varchar(40),
	"notas" varchar(200),
	"registrado_por" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "catalogo_productos" (
	"id" serial PRIMARY KEY NOT NULL,
	"catalogo_id" integer NOT NULL,
	"producto_id" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "catalogos" (
	"id" serial PRIMARY KEY NOT NULL,
	"nombre" varchar(80) NOT NULL,
	"descripcion" varchar(200),
	"creado_por" integer,
	"activo" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "paseos" ADD COLUMN "presupuesto_mercado" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "paseos" ADD COLUMN "presupuesto_licor" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "abonos" ADD CONSTRAINT "abonos_huesped_id_huespedes_id_fk" FOREIGN KEY ("huesped_id") REFERENCES "public"."huespedes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "abonos" ADD CONSTRAINT "abonos_registrado_por_usuarios_id_fk" FOREIGN KEY ("registrado_por") REFERENCES "public"."usuarios"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "catalogo_productos" ADD CONSTRAINT "catalogo_productos_catalogo_id_catalogos_id_fk" FOREIGN KEY ("catalogo_id") REFERENCES "public"."catalogos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "catalogo_productos" ADD CONSTRAINT "catalogo_productos_producto_id_productos_id_fk" FOREIGN KEY ("producto_id") REFERENCES "public"."productos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "catalogos" ADD CONSTRAINT "catalogos_creado_por_usuarios_id_fk" FOREIGN KEY ("creado_por") REFERENCES "public"."usuarios"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "abonos_huesped_idx" ON "abonos" USING btree ("huesped_id");--> statement-breakpoint
CREATE UNIQUE INDEX "catalogo_productos_par_idx" ON "catalogo_productos" USING btree ("catalogo_id","producto_id");--> statement-breakpoint
CREATE INDEX "catalogo_productos_catalogo_idx" ON "catalogo_productos" USING btree ("catalogo_id");--> statement-breakpoint
CREATE INDEX "catalogos_creador_idx" ON "catalogos" USING btree ("creado_por");--> statement-breakpoint
CREATE UNIQUE INDEX "catalogos_nombre_por_dueno_idx" ON "catalogos" USING btree ("nombre","creado_por");