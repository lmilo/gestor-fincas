# Despliegue

Todo en plan gratuito y **sin dominio propio**. La URL es el subdominio que da
Render, y sirve tal cual para los enlaces de los correos.

| Pieza | Servicio | Plan | Por qué ese |
|---|---|---|---|
| Aplicación | **Render** (Docker) | free | Ya conocido; corre Node con un contenedor propio |
| Base de datos | **Neon** | free | La de Render en plan gratuito **expira a los 30 días y se borra** |
| Correo | **Brevo** | free, 300/día | No exige verificar un dominio por DNS: basta confirmar una dirección, así que sirve un Gmail |
| Limpieza de papelera | **cron-job.org** | free | El plan gratuito de Render no tiene cron jobs |

**Costo total: 0.** Las dos limitaciones a cambio están al final.

---

## 1. Base de datos en Neon

1. Cuenta en [neon.tech](https://neon.tech) y proyecto nuevo:
   - Nombre: `gestor-fincas`
   - **Postgres 16**, la misma versión que usa el `docker-compose` de desarrollo
     y contra la que corren los tests
   - Región **AWS US West 2 (Oregon)**, la misma que el servicio de Render, para
     que cada consulta no cruce el país
2. Copia la cadena de conexión. **Tiene que incluir `?sslmode=require`**.

   Neon ofrece dos: la directa y una con `-pooler`. **Sirven las dos.** El
   cliente detecta el pooler y apaga los prepared statements solo en ese caso,
   porque PgBouncer en modo transaccional los rompe con un
   `prepared statement "s1" does not exist` intermitente que no se reproduce en
   local.

No hay que crear tablas: la aplicación las crea al arrancar (ver §5).

## 2. Correo en Brevo

1. Cuenta en [brevo.com](https://brevo.com).
2. **Senders → Add a sender.** Pon tu correo personal, por ejemplo
   `tunombre@example.com`. Llega un mensaje de confirmación; confírmalo.
   Aquí es donde se ahorra el dominio: Brevo no pide DNS para esto.
3. **SMTP & API → API Keys → Generate a new API key.** Guárdala.

El remitente será algo como `Gestor de Fincas <tunombre@example.com>`. Se ve menos
formal que un `no-reply@tudominio`, y funciona igual.

## 3. Aplicación en Render

1. Sube el repositorio a GitHub.
2. En Render: **New → Blueprint**, conecta el repositorio. Lee `render.yaml` y
   arma el servicio solo.
3. Llena las variables que quedaron marcadas como `sync: false`:

   | Variable | Valor |
   |---|---|
   | `DATABASE_URL` | la cadena de Neon del paso 1 |
   | `NUXT_BREVO_API_KEY` | la clave del paso 2 |
   | `NUXT_SMTP_FROM` | `Gestor de Fincas <tunombre@example.com>` |

   `NUXT_SESSION_PASSWORD` y `NUXT_CRON_SECRET` los genera Render solo.

4. **Corrige `NUXT_URL_PUBLICA`.** En `render.yaml` está puesta como
   `https://gestor-fincas.onrender.com`, pero Render le agrega un sufijo si ese
   nombre ya está tomado. Mira la URL real que quedó arriba en el panel y ponla
   exacta.

   > Si esta variable queda mal, la aplicación funciona pero **nadie puede
   > registrarse**: los enlaces de verificación llevan a una URL que no existe.

## 4. La primera cuenta

Con registro abierto no hay que sembrar nada: entra a la URL, dale **Crear
cuenta**, confirma el correo que te llega, y ya. Desde ahí invitas a los demás.

Los **catálogos de fábrica** (Asado, Sancocho, Solo lo esencial…) se siembran
solos al arrancar, junto a las migraciones: son datos de referencia y sin consola
no había otra forma de ponerlos. Necesitan que los productos ya estén; si no
están, el arranque lo dice en el log y no deja nada a medias.

Los **productos y las tiendas** sí hay que sembrarlos una vez, o el catálogo
arranca vacío. Sin consola en el plan gratuito, la vía es local:

```bash
DATABASE_URL="<la cadena de Neon>" \
SEED_PASSWORD="una-clave-tuya-que-nadie-sepa" \
  pnpm exec tsx server/db/seed.ts
```

**`SEED_PASSWORD` no es opcional aquí.** Sin ella la semilla usa la clave de
desarrollo, que está escrita en el repositorio: cualquiera que lo lea podría
entrar con `camilo@gestor-fincas.local`. En tu máquina eso da igual; contra una
base a la que llega internet, no.

Esa cuenta puedes borrarla después, cuando ya tengas la tuya por el registro.

## 5. Las migraciones se aplican solas

`server/plugins/migrar.ts` las corre al arrancar el contenedor. Es la única forma
que funciona en el plan gratuito, que no da consola para lanzar un comando.

Un detalle que costó encontrar: el plugin usa `import.meta.dev` y no
`import.meta.env.PROD`. La segunda no existe en el build de Nitro, así que la
condición se resolvía en tiempo de compilación y el plugin entero se eliminaba
como código muerto: el contenedor arrancaba sin migrar y sin decir una palabra.

Para comprobar que quedó bien, el log del despliegue debe traer:

```
[migrar] migraciones al día
```

## 6. Limpieza de la papelera

Los paseos borrados se guardan 30 días. Hay que dispararlo desde fuera:

1. En [cron-job.org](https://cron-job.org), trabajo nuevo:
   - URL: `https://<tu-url>/api/cron/limpiar-papelera`
   - Método: **POST**
   - Cabecera: `x-cron-secret: <el valor de NUXT_CRON_SECRET>`
   - Cada día a cualquier hora
2. Ese secreto lo lees en Render, en el panel de variables del servicio.

Sin el secreto correcto el endpoint responde **404**, no 401: al que no lo trae
no se le confirma que la ruta existe.

## 7. Comprobar que quedó bien

```bash
curl https://<tu-url>/api/salud
# {"ok":true,"base":"arriba"}
```

Ese endpoint toca la base a propósito. Un proceso que responde pero no llega a
Postgres está caído para lo que importa, y Render lo usa como health check.

Después, a mano:

1. Crear cuenta → llega el correo → confirmar → entra
2. Crear un paseo → invitar a otro correo tuyo → aceptar desde otra sesión
3. En Mercado, dale **Buscar** a cualquier producto: deben responder Éxito y D1

---

## Las dos limitaciones del plan gratuito

**El servicio se duerme.** Tras 15 minutos sin tráfico, Render apaga el
contenedor. El siguiente acceso tarda entre 30 y 60 segundos en despertar. Para
un grupo que entra dos veces por semana es tolerable, pero es lo primero que van
a notar. Se quita con el plan de 7 USD/mes.

**El scraping puede fallar más que en local.** Hoy las consultas a Éxito y D1
salen desde una IP residencial. Desde una IP de datacenter, Cloudflare es más
agresivo. No rompe nada — la aplicación está hecha para degradar a captura
manual — pero no sorprenda si el botón Buscar acierta menos que en tu casa.

## Lo que hay que tener en cuenta si algún día escala

**El freno de abuso vive en memoria** (`server/utils/frenar-abuso.ts`). Con una
instancia funciona. Con varias, cada una llevaría su propia cuenta y el límite
real sería el número de instancias multiplicado por el límite. Y en serverless no
frenaría nada: cada invocación puede ser un proceso nuevo. Si se llega a eso, hay
que moverlo a Postgres.
