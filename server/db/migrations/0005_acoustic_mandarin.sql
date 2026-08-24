DROP INDEX "productos_nombre_idx";--> statement-breakpoint
ALTER TABLE "productos" ADD CONSTRAINT "productos_nombre_empaque_idx" UNIQUE("nombre","presentacion_nombre");