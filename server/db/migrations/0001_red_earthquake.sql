CREATE TYPE "public"."tipo_token" AS ENUM('verificacion', 'reseteo');--> statement-breakpoint
CREATE TABLE "invitaciones" (
	"id" serial PRIMARY KEY NOT NULL,
	"token" varchar(64) NOT NULL,
	"paseo_id" integer NOT NULL,
	"email_destino" varchar(160) NOT NULL,
	"creado_por" integer NOT NULL,
	"expira_en" timestamp with time zone NOT NULL,
	"usado_por" integer,
	"usado_en" timestamp with time zone,
	"revocada_en" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "paseo_colaboradores" (
	"id" serial PRIMARY KEY NOT NULL,
	"paseo_id" integer NOT NULL,
	"usuario_id" integer NOT NULL,
	"invitado_por" integer,
	"aceptado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tokens_cuenta" (
	"id" serial PRIMARY KEY NOT NULL,
	"token" varchar(64) NOT NULL,
	"usuario_id" integer NOT NULL,
	"tipo" "tipo_token" NOT NULL,
	"expira_en" timestamp with time zone NOT NULL,
	"usado_en" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "fincas" ADD COLUMN "creado_por" integer;--> statement-breakpoint
ALTER TABLE "paseos" ADD COLUMN "eliminado_en" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "precios" ADD COLUMN "ignorado" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "usuarios" ADD COLUMN "email_verificado_en" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "invitaciones" ADD CONSTRAINT "invitaciones_paseo_id_paseos_id_fk" FOREIGN KEY ("paseo_id") REFERENCES "public"."paseos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invitaciones" ADD CONSTRAINT "invitaciones_creado_por_usuarios_id_fk" FOREIGN KEY ("creado_por") REFERENCES "public"."usuarios"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invitaciones" ADD CONSTRAINT "invitaciones_usado_por_usuarios_id_fk" FOREIGN KEY ("usado_por") REFERENCES "public"."usuarios"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "paseo_colaboradores" ADD CONSTRAINT "paseo_colaboradores_paseo_id_paseos_id_fk" FOREIGN KEY ("paseo_id") REFERENCES "public"."paseos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "paseo_colaboradores" ADD CONSTRAINT "paseo_colaboradores_usuario_id_usuarios_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."usuarios"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "paseo_colaboradores" ADD CONSTRAINT "paseo_colaboradores_invitado_por_usuarios_id_fk" FOREIGN KEY ("invitado_por") REFERENCES "public"."usuarios"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tokens_cuenta" ADD CONSTRAINT "tokens_cuenta_usuario_id_usuarios_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."usuarios"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "invitaciones_token_idx" ON "invitaciones" USING btree ("token");--> statement-breakpoint
CREATE INDEX "invitaciones_paseo_idx" ON "invitaciones" USING btree ("paseo_id");--> statement-breakpoint
CREATE UNIQUE INDEX "invitaciones_pendiente_idx" ON "invitaciones" USING btree ("paseo_id","email_destino") WHERE "invitaciones"."usado_en" is null and "invitaciones"."revocada_en" is null;--> statement-breakpoint
CREATE UNIQUE INDEX "paseo_colaboradores_par_idx" ON "paseo_colaboradores" USING btree ("paseo_id","usuario_id");--> statement-breakpoint
CREATE INDEX "paseo_colaboradores_usuario_idx" ON "paseo_colaboradores" USING btree ("usuario_id");--> statement-breakpoint
CREATE UNIQUE INDEX "tokens_cuenta_token_idx" ON "tokens_cuenta" USING btree ("token");--> statement-breakpoint
CREATE INDEX "tokens_cuenta_usuario_idx" ON "tokens_cuenta" USING btree ("usuario_id","tipo");--> statement-breakpoint
ALTER TABLE "fincas" ADD CONSTRAINT "fincas_creado_por_usuarios_id_fk" FOREIGN KEY ("creado_por") REFERENCES "public"."usuarios"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "paseos_creador_idx" ON "paseos" USING btree ("creado_por");