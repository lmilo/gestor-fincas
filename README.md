# Gestor de Fincas

Organiza paseos de finca con amigos: compara fincas candidatas, registra quién
va, calcula cuánto mercado y licor comprar según la gente confirmada, compara
precios entre D1, Ara y Éxito, y liquida cuánto le toca pagar a cada uno.

**Demo:** https://gestor-fincas.onrender.com — crea tu propia cuenta (el registro es
abierto). Está en Render free: si lleva rato sin uso, la primera carga tarda
unos 50 s en despertar.

![Resumen de un paseo](docs/capturas/paseo-escritorio.png)

| Productos y precios | Vista móvil |
|---|---|
| ![Productos](docs/capturas/productos-escritorio.png) | ![Móvil](docs/capturas/paseo-movil.png) |

**Stack:** Nuxt 4 + Nitro, Drizzle ORM, PostgreSQL, `nuxt-auth-utils`, Tailwind 4,
Zod y Vitest. Despliegue en Render con la base en Neon (ver [`DESPLIEGUE.md`](./DESPLIEGUE.md)).

**Estado:** funcional. Cuentas con registro abierto, paseos privados, invitaciones
por correo, fincas, huéspedes, mercado y liquidación por persona. CI con typecheck,
build y 173 tests, entre ellos los de aislamiento entre usuarios. Los precios de
las tiendas se consultan por scraping manual y pueden fallar si el sitio cambia;
lo que no se encuentra se escribe a mano.

<details>
<summary>English summary</summary>

Trip planner for group getaways to rented country houses ("fincas"): compare
candidate houses, track confirmed guests, estimate groceries and drinks per
head, compare prices across Colombian supermarkets (D1, Ara, Éxito) and split
the bill. Open sign-up, private trips, email invitations for collaborators.
Stack: Nuxt 4, Drizzle, PostgreSQL, Tailwind 4, Vitest; deployed on Render +
Neon. UI and domain are in Spanish. Run it locally with Docker (PostgreSQL +
Mailpit) as described under "Arranque". MIT licensed.

</details>

Los planes, con decisiones y fases, están en [`PLAN.md`](./PLAN.md) (el sistema)
y [`PLAN-MULTIUSUARIO.md`](./PLAN-MULTIUSUARIO.md) (cuentas y colaboración).

---

## Arranque

Requisitos: Node 24 (vía `mise`), pnpm y Docker.

```bash
pnpm install
cp .env.example .env          # cambia NUXT_SESSION_PASSWORD por una clave propia
docker compose up -d          # PostgreSQL en 5437 + Mailpit en 1026/8026
pnpm db:migrate
pnpm db:seed
pnpm dev
```

- Aplicación: http://localhost:3000
- **Bandeja de correo (Mailpit): http://localhost:8026** — aquí caen las
  verificaciones de cuenta, las recuperaciones de contraseña y las invitaciones.
  Sin esto no hay forma de probar esos flujos en local.

El puerto es **5437** a propósito: `gestion-glosas` ya ocupa el 5436 y así los
dos proyectos corren al tiempo.

### Cuenta de desarrollo

La semilla crea **una** cuenta, ya verificada:

```
camilo@gestor-fincas.local  ·  Finca2026*
```

Las demás personas llegan por el formulario de registro o por una invitación, no
sembradas a mano. El nombre y el correo se cambian en `server/db/seed.ts`.

---

## Quién ve qué

| Quién | Cómo entra | Qué puede hacer |
|---|---|---|
| **Huésped** | link de WhatsApp, sin cuenta | anotarse a sí mismo, y nada más |
| **Colaborador** | invitación por correo | todo dentro de los paseos donde lo invitaron |
| **Creador del paseo** | lo creó | lo mismo, y no se lo puede sacar del equipo |

Los colaboradores son iguales al creador: pueden anotar fincas, confirmar gente,
armar el mercado, llevar las cuentas, invitar a más gente y borrar el paseo. Se
decidió así a propósito. El borrado es suave y se restaura desde la papelera
durante 30 días, para que un clic accidental no sea definitivo.

**Lo privado y lo compartido:**

| Dato | Alcance | Por qué |
|---|---|---|
| Paseos, huéspedes, cuentas, notas | privados del paseo | aquí viven los teléfonos y los documentos |
| Fincas | privadas de quien las agregó, visibles para su equipo | una finca lleva teléfono de contacto y notas |
| Productos y raciones | globales | una ración de arroz es la misma para todos |
| Precios de tiendas | **globales, con procedencia visible** | el precio en Éxito es el mismo para todos, y más gente capturando precios es mejor información para todos |

Los precios globales traen un riesgo: cualquiera con cuenta puede meter uno
falso. Por eso cada captura guarda quién la hizo, de dónde vino y cuándo, y
cualquiera puede marcarla como ignorada sin borrar el rastro.

---

## Comandos

| Comando | Qué hace |
|---|---|
| `pnpm dev` | Servidor de desarrollo |
| `pnpm build` | Compila para producción |
| `pnpm typecheck` | Revisa tipos con `vue-tsc` |
| `pnpm test` | Toda la suite |
| `pnpm test:unit` | Solo tests unitarios (el motor de cálculo) |
| `pnpm test:api` | Solo tests de integración de la API |
| `pnpm db:generate` | Genera la migración a partir de `schema.ts` |
| `pnpm db:migrate` | Aplica las migraciones pendientes |
| `pnpm db:seed` | Siembra cuentas y tiendas |
| `pnpm db:reset` | **Destructivo.** Vacía el esquema. Solo corre contra localhost |
| `pnpm db:studio` | Explorador visual de la base |

---

## Cómo está organizado

```
app/                Nuxt: páginas, layouts, componentes, composables
server/api/         Endpoints
server/db/          Esquema Drizzle, migraciones, semilla
server/utils/       Motor de cálculo, proveedores de precios, guardas
shared/utils/       Formato y utilidades que usan cliente y servidor
tests/              Unitarios en la raíz, integración en tests/api/
_branding/          Dirección visual: marca, tokens, layout, moodboard
herramientas/       Scripts de un solo uso: paleta e iconos (ver su README)
public/             Iconos generados por herramientas/generar-favicon.mjs
```

---

## Cómo se usa

1. **Crea un paseo** con sus fechas. Los *días de consumo* salen de las noches + 1, porque quien llega el sábado y se va el domingo come dos días.
2. **Anota fincas candidatas** y compáralas: la tabla normaliza a total las que se cotizan por noche y muestra el valor por persona.
3. **Comparte el link** de la pestaña Huéspedes. Quien entra queda pendiente hasta que lo confirmes.
4. **Trae un catálogo** en Mercado y Licor —«Asado», «Sancocho», «Solo lo esencial»— y quita lo que no vayas a comprar. Las cantidades se calculan solas contra los confirmados, y se pueden sobrescribir por paseo.
5. **Pon un presupuesto** por sección: finca, mercado, licor y transporte. Avisa distinto si ya te pasaste o si te vas a pasar comprando lo que falta, y nunca bloquea: nadie queda trabado en el supermercado por un aviso.
6. **Pon precios** en la misma celda donde se leen, o abre *Detalles* de un producto: ahí están los precios de las tres tiendas, el buscador del catálogo de Éxito y D1 —con el término editable, porque «Aguardiente» a secas devuelve veinte antes de llegar al que buscabas—, y de dónde sale la cantidad sugerida.
7. **Liquidación** dice cuánto le toca a cada uno, desglosado, y lleva la cuenta de los abonos: cuánto ha puesto cada quien, cuánto le falta o le sobra, y cuánto falta por recoger en total.

---

## Tres cosas que muerden si se olvidan

**Los mensajes de error van en el cuerpo, no en `statusMessage`.** El status line
de HTTP solo admite ASCII, así que h3 le quita los acentos y «Ese teléfono ya
está anotado» sale en pantalla como «Ese telfono ya est anotado». Para lanzar un
error con mensaje legible se usa `errorApp(409, 'mensaje')` del servidor, y en el
cliente se lee con `mensajeError(e)`.

**Un esquema de actualización no puede tener `.default()`.** `.partial()` de Zod
vuelve los campos opcionales, pero un default sigue inyectándose cuando el campo
no viene: un PATCH con un solo campo salía de Zod con todo lo demás en valores
de fábrica y el `.set()` de Drizzle los escribía encima. Confirmar un huésped le
borraba si toma licor; editar un vehículo le ponía el gasto en cero. Por eso los
campos se declaran sin default en `<algo>Campos` y el default vive solo en la
variante de creación. `tests/esquemas.spec.ts` lo cubre.

**Un archivo nuevo en `shared/utils/` exige reiniciar el dev server.** Nuxt
descubre los auto-imports al arrancar; con HMR el typecheck pasa limpio y la app
revienta en runtime con `X is not defined`.

---

## Dos decisiones del modelo de datos que conviene conocer

**La finca elegida no se guarda en `paseos`.** Se deriva del estado `elegida` en
`paseo_fincas`, con un índice único parcial que impide que haya dos. Guardarla
también en `paseos` sería la misma verdad en dos sitios, libre de
desincronizarse.

**Un producto puede existir en varios empaques.** El único va sobre
`(nombre, presentacion_nombre)`: «Aguardiente» en botella de 750 y en garrafa de
2000 son cosas distintas de comprar, con precios distintos. Para dos referencias
del mismo empaque —tapa azul y tapa roja— lo que cambia es el nombre. Ojo con el
efecto de esto: dos productos con el mismo nombre en la lista de un paseo suman
su ración **dos veces**, porque son filas distintas para el motor. La lista lo
avisa en la fila, sin bloquear: a veces sí se compran los dos. La copia se saca
con *Duplicar*, en el catálogo de productos o desde el modal de un producto
dentro del paseo —ahí la copia entra a esa lista de una, que es donde uno se da
cuenta de que le falta la garrafa.

**La ración sugerida sale del catálogo, no de una tabla escrita a mano.** Al
crear un producto, el campo se prellena con la mediana de la ración de los
productos que ya existen en esa categoría y esa unidad. Mediana y no promedio:
hay valores sueltos —un mezclador de 1000 g por persona— que arrastrarían el
promedio de su categoría. Una tabla fija se quedaría vieja en cuanto alguien
ajusta una ración; el catálogo lleva las que este grupo ya decidió.

**Las cantidades de mercado no se guardan.** Se derivan de los huéspedes
confirmados y los días de consumo, que cambian cada vez que alguien se registra.
Persistirlas sería garantizar que queden viejas. Lo único que se guarda es el
override manual, que sí es un hecho: alguien decidió comprar otra cosa.

**El saldo de cada huésped tampoco.** Es la cuota que le toca menos los abonos
que tiene anotados, y la cuota se mueve cada vez que entra alguien o cambia un
precio. Lo que se guarda son los abonos, que son hechos con fecha: «puso 200.000
el 11 de enero». La marca de «saldado» sí se guarda, pero la sincroniza el
servidor con los abonos: quien no tiene ninguno la conserva a mano, para los que
pagaron por fuera y nadie anotó.

**Los catálogos de fábrica tienen `creado_por` nulo.** Se ven desde cualquier
cuenta y no se pueden editar: son el punto de partida de todo el mundo, y
cambiarlos se los cambiaría a los demás. Para hacerse una variante propia hay un
botón que los duplica.

---

## Precios: qué es automático y qué no

| Tienda | Estado |
|---|---|
| **Éxito** | Consultable. Corre sobre VTEX (`www.exito.com`) |
| **D1** | Consultable. También VTEX, en `www.d1.com.co` |
| **Ara** | Manual. No se le conoce catálogo web con precios; su dominio no resuelve |

> **Corrección.** Durante buena parte de la construcción este README afirmó que
> D1 no publicaba precios consultables. Era falso: D1 corre sobre VTEX igual que
> Éxito y su API de catálogo responde con precios reales. Las dos comparten un
> solo adaptador, `proveedorVtex`, al que solo se le cambia el host. Si mañana
> aparece la fuente de Ara y también es VTEX, es una línea en el registro de
> `server/utils/precios-tiendas/index.ts`.

El botón *buscar precios* consulta las tres en paralelo y **propone candidatos
sin guardarlos**: la persona confirma cuál corresponde de verdad al producto.

Esto no es burocracia. Buscando "arroz", Éxito devuelve un *Bloqueador Solar De
Arroz* y un juguete *Minichefs Modelo Arroz*; D1 devuelve un *Kit #3 Donación -
Alimentos*. Guardar el primer resultado automáticamente metería precios falsos
en las cuentas del paseo, que es justo el error que este sistema existe para
evitar.

Cada precio guarda su fecha y la interfaz avisa cuando pasa de 30 días. Si las
tres tiendas fallan, todo se captura a mano y la aplicación funciona igual.

---

## Tests

```bash
pnpm test        # 173 tests
pnpm test:unit   # 79 — el motor de cálculo y los esquemas, en milisegundos
pnpm test:api    # 94 — la app real contra una base aparte
```

**Si la suite de integración falla con `ECONNREFUSED`, baja el dev server.** Las
dos levantan Nuxt sobre el mismo `.nuxt` y compiten: el servidor de tests a veces
no alcanza a arrancar. Con el dev server abajo la suite además tarda un tercio.

**`tests/api/aislamiento.spec.ts` es el más importante del repositorio.** Recorre
los 30 endpoints que reciben un `paseoId` con una cuenta ajena y exige 404 en
todos. Agregar una ruta nueva bajo `/api/paseos/[id]/` sin guarda hace fallar esa
suite, que es la única forma de saber que no se quedó ninguna por fuera.

Los unitarios cubren el motor: raciones, redondeo a presentación, exclusión de
vegetarianos, comparación entre tiendas, totales parciales y los cuatro modos de
transporte. Los de integración levantan Nuxt y comprueban lo que ningún test
unitario puede: que cada endpoint aplique de verdad su guarda, y que el registro
público solo pueda lo que debe poder.

La base de tests es `gestor_fincas_test` en el mismo contenedor:

```bash
docker exec fincas-postgres psql -U fincas -d postgres -c "CREATE DATABASE gestor_fincas_test OWNER fincas;"
DATABASE_URL=postgresql://fincas:fincas@localhost:5437/gestor_fincas_test pnpm exec tsx server/db/migrate.ts
```


---

## Iconos

`public/favicon.svg`, `favicon.ico` (16, 32 y 48 px), `apple-touch-icon.png` y
`icono-512.png`.

El motivo es el pie de balance de un libro de contabilidad: tres cifras de
anchos distintos y debajo la doble regla. Es la marca reducida a su gesto
esencial, y a 16 px se lee como «un documento con totales».

Los mapas de bits se dibujan píxel por píxel con
`node herramientas/generar-favicon.mjs`, sin dependencias. A 16 px un icono se
dibuja, no se escala: rasterizar un vector a ese tamaño reparte las líneas de
1 px entre dos filas con antialiasing y el dibujo queda turbio. La retícula está
elegida para que quede una fila de aire entre la regla fina y la gruesa; sin ese
hueco las dos se fusionan y el gesto desaparece.

**Al cambiar el diseño hay que tocar los dos archivos**: la constante `REJILLA`
del script y los `<rect>` de `public/favicon.svg`, que describen el mismo dibujo.
El SVG lleva su propio `prefers-color-scheme` porque el navegador pinta el
favicon sobre la barra de pestañas, y el verde de monte se hunde en una barra
oscura.

---

## Autorización: la regla que no se puede olvidar

Todo endpoint que reciba un `paseoId` **tiene que** llamar a
`exigirAccesoAPaseo(event, paseoId)`. No basta `exigirSesion`: eso solo pregunta
si hay sesión, y con registro abierto cualquiera tiene una.

```ts
export default defineEventHandler(async (event) => {
  const paseoId = idDeRuta(event)
  await exigirAccesoAPaseo(event, paseoId)   // ← sin esta línea, el endpoint
  // …                                       //   queda expuesto a internet
})
```

La guarda responde **404 y no 403** a propósito: un 403 confirma que ese paseo
existe, y esa confirmación ya es información que no se le debe a un desconocido.

Lo mismo para las fincas: si un endpoint recibe un `fincaId` que viene del
cuerpo de la petición, llama a `exigirAccesoAFinca`. Sin eso, poner el id de una
finca ajena en un paseo propio la vuelve legible con su teléfono y sus notas.
