-- Los duplicados que dejo entrar el unique con NULLS DISTINCT: se queda el
-- primero de cada nombre y se van las copias. `catalogo_productos` cae por
-- cascada. En una base que nunca corrio la semilla dos veces esto no borra nada.
DELETE FROM "catalogos" WHERE "id" IN (
  SELECT "id" FROM (
    SELECT "id", row_number() OVER (PARTITION BY "nombre", "creado_por" ORDER BY "id") AS n
    FROM "catalogos"
  ) d WHERE d.n > 1
);--> statement-breakpoint
DROP INDEX "catalogos_nombre_por_dueno_idx";--> statement-breakpoint
ALTER TABLE "catalogos" ADD CONSTRAINT "catalogos_nombre_por_dueno_idx" UNIQUE NULLS NOT DISTINCT("nombre","creado_por");