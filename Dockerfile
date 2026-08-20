# Construcción en dos etapas: la imagen final no arrastra ni el código fuente ni
# las dependencias de desarrollo, que son la mayor parte del peso.
FROM node:24-alpine AS build
WORKDIR /app
RUN corepack enable

# Instalar y construir en la misma etapa: pnpm verifica que node_modules
# corresponda al lockfile antes de ejecutar un script, y copiarlo desde otra
# etapa hace fallar esa comprobación.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

COPY . .
# Las claves reales llegan por entorno en tiempo de ejecución; durante el build
# solo hace falta que la variable exista para que la configuración se lea.
ENV DATABASE_URL=postgresql://build:build@localhost:5432/build
RUN pnpm build

FROM node:24-alpine AS runtime
WORKDIR /app

# No correr como root: si alguien escapa del proceso, que no sea con todo
RUN addgroup -S fincas && adduser -S fincas -G fincas

ENV NODE_ENV=production
ENV NITRO_PORT=3000
ENV NITRO_HOST=0.0.0.0

# .output trae su propio node_modules con lo justo para ejecutar
COPY --from=build --chown=fincas:fincas /app/.output ./.output
# Las migraciones no van dentro de .output y el plugin las aplica al arrancar
COPY --from=build --chown=fincas:fincas /app/server/db/migrations ./server/db/migrations

USER fincas
EXPOSE 3000

# Nitro sirve la aplicación entera desde su propio servidor: sin proxy delante
CMD ["node", ".output/server/index.mjs"]
