# Gestor de Fincas — Plan de construcción

Sistema web para que un grupo de amigos organice paseos de finca: comparar fincas
candidatas, registrar quién va, calcular cuánto mercado y licor comprar según la
gente confirmada, comparar precios entre D1 / Ara / Éxito, y liquidar cuánto le
toca pagar a cada uno.

> Estado: **terminado**. Las 10 fases quedaron construidas y verificadas el 2026-08-19.

---

## 1. Decisiones cerradas

| Tema | Decisión |
|---|---|
| Stack | Idéntico a `gestion-glosas`: Nuxt 4 + Nitro + Drizzle + PostgreSQL (Docker) + `nuxt-auth-utils` + Tailwind 4 + reka-ui + Zod + Vitest + mise/Node 24 + pnpm |
| Alcance | Varios paseos, con histórico. Cada paseo tiene su finca, fechas, huéspedes, mercado, licor y transporte |
| Acceso | 3 cuentas con login, **los 3 con los mismos permisos**. Sin login solo se puede autorregistrar como asistente |
| Fincas | Se listan y comparan. Cada una lleva **estado**: candidata / descartada / elegida / reservada. Sin votación |
| Adjuntos | Solo links (Airbnb, Booking, Instagram) y notas. Sin storage de archivos |
| Registro de huéspedes | Link público por paseo → queda **pendiente** → un admin lo **confirma**. Solo los confirmados cuentan |
| Datos del huésped | Nombre y teléfono, documento, contacto de emergencia, preferencias de consumo (toma licor / restricción alimentaria) |
| Cantidades | Ración por persona/día por producto, catálogo semilla colombiano. **Sin motor de recetas** |
| Precios | Scraping por botón manual, producto por producto. Lo que no se encuentre, se escribe a mano |
| Reparto | Partes iguales entre confirmados (todos van las mismas noches, solo adultos) |
| Licor | Configurable por paseo: se prorratea entre todos, o solo entre quienes marcaron que toman |
| Transporte | 4 modos por paseo (ver §4). Un huésped puede marcarse "llega por su cuenta" y queda excluido |
| Pagos | Check simple pagó / no pagó |
| Estética | Cálido, finca colombiana: tierras, verdes de montaña, madera. Serif con carácter en títulos |
| Deploy | Fase 1 local con Docker. Fase 2, Render (mismo camino de `gestion-glosas`) |
| Idioma | Interfaz, dominio y commits en español. Código y tipos en inglés salvo términos de dominio |

### Supuestos que asumo (decime si alguno está mal)

1. **Nombre y teléfono/WhatsApp del huésped van sí o sí**, aunque no los marcaste — sin ellos no hay a quién cobrarle. Los demás campos son opcionales.
2. **Moneda COP sin decimales**, formato `es-CO`, zona horaria `America/Bogota`.
3. Las fincas viven en un **catálogo global** y cada paseo las referencia (ver §3). Elegiste "varios paseos", y esta variante lo cumple sin que tengas que volver a escribir la misma finca en cada paseo.
4. El valor de la finca se guarda con su **modalidad** (`por_noche` o `total`), porque los arriendos se cotizan de las dos formas. La app normaliza a total.
5. Los **días de consumo** por defecto son `noches + 1` (llegan sábado, se van domingo = 2 días de comida), editable por paseo.

---

## 2. Lo que hay que decir sobre el scraping, antes de construirlo

Es la parte más frágil del proyecto y prefiero dejarlo escrito:

- **Éxito** — viable. Corre sobre VTEX y tiene búsqueda de catálogo consultable
  (`/api/catalog_system/pub/products/search?ft=<término>`). Hay Cloudflare de por
  medio, así que puede exigir headers realistas y va a fallar de vez en cuando.
- **D1** — **viable también.** Corre sobre VTEX en `www.d1.com.co` y expone la
  misma ruta de catálogo con precios reales.
- **Ara** — sin fuente. Su dominio no resuelve y no se le conoce catálogo web con
  precios por producto.

> **Este análisis estuvo mal la primera vez.** El plan original decía que D1
> vendía solo por Rappi y no tenía catálogo propio. Al verificarlo contra la web
> resultó que sí lo tiene, sobre VTEX, y que los precios son bastante más bajos
> que en Éxito: arroz Diana de 500 g a $1.990 contra $14.850. Se corrigió
> refactorizando el adaptador de Éxito a un `proveedorVtex` genérico que sirve
> para las dos con solo cambiarle el host.

Cómo lo resuelvo sin vender humo:

1. Se define una interfaz `ProveedorPrecios` y un adaptador por tienda.
2. `exito.ts` hace la consulta real. `d1.ts` y `ara.ts` se implementan como
   proveedores que reportan `no_disponible` de forma explícita, con el lugar exacto
   donde meter una fuente si aparece.
3. El botón "buscar precios" corre los tres en paralelo con timeout. **Devuelve
   candidatos, no guarda automáticamente**: vos elegís cuál de los resultados
   corresponde realmente a tu producto. Esto evita que "arroz" traiga el precio de
   un arroz de 5 kg importado.
4. Toda tienda que no responde muestra su campo de precio manual, con la fecha de
   la última captura para que sepas si el dato ya está viejo.

**Resultado esperado y honesto:** Éxito automático la mayoría de las veces, D1 y
Ara manuales. La app funciona al 100% aunque los tres fallen.

---

## 3. Modelo de datos

Drizzle + PostgreSQL. Nombres de tabla en español, como en `gestion-glosas`.

### Núcleo

**`usuarios`** — las 3 cuentas admin
`id`, `nombre`, `email` (único), `password_hash`, `creado_en`

**`paseos`**
`id`, `nombre`, `token_publico` (único, para el link), `estado` (`planeando` | `confirmado` | `finalizado` | `cancelado`), `fecha_inicio`, `fecha_fin`, `dias_consumo` (default `noches + 1`), `modo_transporte`, `transporte_monto_global`, `transporte_valor_persona`, `prorrateo_licor` (`todos` | `solo_bebedores`), `notas`, `creado_por`, `creado_en`
· *La finca elegida **no** se guarda aquí: se deriva de `paseo_fincas`. Ver abajo.*

**`fincas`** — catálogo global reutilizable
`id`, `nombre`, `ubicacion`, `capacidad_personas`, `valor`, `modalidad_valor` (`por_noche` | `total`), `url`, `telefono_contacto`, `notas`, `creado_en`

**`paseo_fincas`** — qué fincas se están evaluando en cada paseo
`id`, `paseo_id`, `finca_id`, `estado` (`candidata` | `descartada` | `elegida` | `reservada`), `valor_negociado` (override opcional), `notas`
· *Regla:* máximo una finca en estado `elegida` por paseo, impuesta por un
  **índice único parcial** (`unique (paseo_id) where estado = 'elegida'`), no por
  código de aplicación.

> **Corrección al plan original, aplicada en fase 0.** El plan guardaba además un
> `finca_elegida_id` en `paseos`. Es la misma verdad en dos sitios y queda libre
> de desincronizarse: bastaría un update a `paseo_fincas` que no toque `paseos`.
> Ahora la finca elegida se deriva del estado, y la base garantiza que sea una sola.

**`huespedes`** — por paseo
`id`, `paseo_id`, `nombre_completo`, `telefono`, `documento`, `contacto_emergencia_nombre`, `contacto_emergencia_telefono`, `estado` (`pendiente` | `confirmado` | `rechazado`), `toma_licor`, `restriccion_alimentaria` (`ninguna` | `vegetariano` | `vegano` | `alergia`), `restriccion_detalle`, `llega_por_su_cuenta`, `pago_realizado`, `pago_marcado_en`, `origen_registro` (`publico` | `admin`), `creado_en`

### Transporte

**`vehiculos`** — solo se usan en modo `por_vehiculo`
`id`, `paseo_id`, `huesped_id` (conductor), `descripcion`, `cupos`, `gasto_total`

**`vehiculo_pasajeros`** — `vehiculo_id`, `huesped_id` (único por paseo: nadie va en dos carros)

### Mercado y licor

**`tiendas`** — semilla fija: D1, Ara, Éxito. Tabla, no enum, por si mañana entra Olímpica.
`id`, `nombre`, `slug`, `color`, `soporta_scraping`, `activa`

**`productos`** — catálogo global
`id`, `nombre`, `tipo` (`mercado` | `licor`), `categoria`, `unidad_medida` (`g` | `ml` | `unidad`), `racion_por_persona_dia`, `presentacion_cantidad`, `presentacion_nombre` (ej. "bolsa 500 g"), `excluye_vegetarianos`, `activo`, `notas`

**`precios`** — histórico, nunca se sobreescribe
`id`, `producto_id`, `tienda_id`, `valor`, `capturado_en`, `origen` (`scraping` | `manual`), `url_origen`, `registrado_por`
· El precio vigente es la fila más reciente por `(producto, tienda)`.

**`paseo_items`** — la lista de compra del paseo
`id`, `paseo_id`, `producto_id`, `cantidad_override` (nullable), `tienda_elegida_id` (nullable = usar la más barata), `comprado`, `notas`, `creado_en`

> **Corrección al plan original, aplicada en fase 0.** El plan persistía
> `cantidad_calculada` y `unidades_a_comprar`. Ambas se derivan de los huéspedes
> confirmados y los días de consumo, que cambian cada vez que alguien se registra:
> guardarlas es garantizar que queden viejas. Se calculan al vuelo. Lo único que
> se persiste es el **override manual**, que sí es un hecho — alguien decidió
> comprar otra cosa.

---

## 4. Reglas de cálculo

Todo esto vive en `server/utils/calculo/` como funciones puras, y se prueba con
Vitest sin tocar la base de datos. Es el corazón del sistema.

### 4.1 Cantidades a comprar

```
personas = huéspedes confirmados del paseo
  · producto de mercado con excluye_vegetarianos → resta vegetarianos y veganos
  · producto de licor                            → solo los que toman

cantidad_calculada = racion_por_persona_dia × personas × dias_consumo
unidades_a_comprar = ceil(cantidad_final ?? cantidad_calculada / presentacion_cantidad)
```

Ejemplo: arroz 100 g/persona/día, 14 confirmados, 2 días → 2 800 g → presentación
de 500 g → **6 bolsas**.

### 4.2 Comparación de precios

Por cada ítem se muestran los 3 precios vigentes y su antigüedad. A nivel de lista:

- **Total si comprás todo en D1** / **todo en Ara** / **todo en Éxito**
- **Total óptimo**: cada producto donde esté más barato, con la ruta de compra
- Ahorro del óptimo frente a la tienda única más barata
- Ítems sin precio en alguna tienda quedan marcados: el total de esa tienda se
  reporta como **parcial**, nunca se compara un total incompleto contra uno completo

### 4.3 Liquidación

```
costo_finca      = finca elegida (normalizada a total)
costo_mercado    = Σ (unidades × precio efectivo)
costo_licor      = Σ (unidades × precio efectivo)
costo_transporte = según modo (abajo)

confirmados = huéspedes en estado confirmado

cuota_finca(h)   = costo_finca / confirmados
cuota_mercado(h) = costo_mercado / confirmados
cuota_licor(h)   = licor_prorrateo == 'todos'
                     ? costo_licor / confirmados
                     : h.toma_licor ? costo_licor / bebedores : 0
```

**Transporte, por modo del paseo:**

| Modo | Cálculo |
|---|---|
| `sin_transporte` | 0 |
| `global` | `transporte_monto_global / (confirmados que NO llegan por su cuenta)` |
| `por_vehiculo` | por cada vehículo: `gasto_total / ocupantes`. Quien no está en ningún vehículo paga 0 |
| `por_persona` | `transporte_valor_persona`, salvo que llegue por su cuenta |

Salida por huésped: 4 líneas desglosadas + total + estado de pago. Y a nivel de
paseo: costo total, recaudado, pendiente.

**Redondeo:** todo se calcula en pesos enteros. El residuo de la división se asigna
al primer huésped por orden alfabético, y se muestra explícitamente para que nadie
se pregunte por qué a uno le tocaron $3 más.

---

## 5. Pantallas

### Públicas (sin login)
- `/` — presentación + acceso
- `/entrar` — login
- `/p/[token]` — página pública del paseo: finca elegida, fechas, cupo, cuota estimada, y formulario de registro
- `/p/[token]/listo` — confirmación de "quedaste pendiente de aprobación"

### Privadas
- `/paseos` — lista con estado, fechas y conteo de gente
- `/paseos/[id]` — tablero: finca, fechas, confirmados vs cupo, cuota por persona, recaudo, botón para copiar el link público
- `/paseos/[id]/fincas` — candidatas, estados y **tabla comparativa** (capacidad, valor total, valor por persona, link)
- `/paseos/[id]/huespedes` — pendientes por confirmar arriba, luego confirmados; marcar pago
- `/paseos/[id]/mercado` — lista calculada, cantidades, comparativa de precios, total por tienda
- `/paseos/[id]/licor` — igual, con el switch de prorrateo
- `/paseos/[id]/transporte` — modo y, si aplica, vehículos y ocupantes
- `/paseos/[id]/liquidacion` — cuánto le toca a cada quien, desglosado, e imprimible
- `/fincas` — catálogo global
- `/productos` — catálogo global: raciones, presentaciones y precios por tienda
- `/cuenta` — cambio de contraseña

---

## 6. Fases de construcción

| # | Fase | Entrega |
|---|---|---|
| 0 | ~~**Andamiaje**~~ ✅ | Nuxt 4, `mise.toml`, `docker-compose.yml` (Postgres en 5437), Drizzle con las 11 tablas y su primera migración, Tailwind 4 con tokens provisionales, `nuxt-auth-utils`, semilla de cuentas y tiendas, `README.md`. Verificado: `db:migrate` + `db:seed` + SSR contra la base + `typecheck` limpio |
| 1 | ~~**Branding**~~ ✅ | `_branding/` con `BRAND.md`, `TOKENS.md`, `LAYOUT.md`, `MOODBOARD.md` + tokens CSS + layout base. **Se revisa con vos antes de seguir** |
| 2 | ~~**Auth y paseos**~~ ✅ | Login, sesión, CRUD de paseos, generación del token público |
| 3 | ~~**Fincas**~~ ✅ | Catálogo global, candidatas por paseo, estados, tabla comparativa |
| 4 | ~~**Huéspedes**~~ ✅ | Registro público, cola de confirmación, datos, marcar pago |
| 5 | ~~**Catálogo de productos**~~ ✅ | Productos, raciones, presentaciones, tiendas, precios manuales, seed colombiano (~60 productos) |
| 6 | ~~**Motor de cálculo**~~ ✅ | Cantidades de mercado y licor, lista de compra, comparativa de precios entre tiendas |
| 7 | ~~**Scraping**~~ ✅ | Interfaz `ProveedorPrecios`, adaptador real de Éxito, D1/Ara declarados no disponibles, UI de selección de candidatos |
| 8 | ~~**Transporte**~~ ✅ | Los 4 modos, vehículos y ocupantes |
| 9 | ~~**Liquidación**~~ ✅ | Desglose por huésped, recaudo, vista imprimible |
| 10 | ~~**Cierre**~~ ✅ | Tests (unitarios del motor + integración de API), README, pulido de UI, revisión de accesibilidad |

Deploy a Render se aborda después de la fase 10, cuando ya lo hayas usado en local.

---

## 7. Seed: catálogo colombiano de finca

Raciones por persona/día, calibradas para arrancar y ajustables desde la UI:

**Proteínas** — carne de res 200 g · pollo 250 g · cerdo 180 g · chorizo 1 und · huevos 2 und
**Granos y abarrotes** — arroz 100 g · fríjol seco 70 g · lenteja 60 g · pasta 80 g · aceite 30 ml · sal · panela 60 g · café 15 g · chocolate 20 g
**Verduras y frutas** — papa 200 g · yuca 150 g · plátano 1 und · cebolla 50 g · tomate 80 g · cilantro · limón · aguacate 0,5 und · guayaba 1 und
**Lácteos y panadería** — leche 200 ml · queso 50 g · arepa 2 und · pan 2 und · mantequilla 15 g
**Bebidas no alcohólicas** — agua 1 500 ml · gaseosa 400 ml · jugo/pulpa 200 ml
**Aseo y desechables** — papel higiénico · bolsas de basura · servilletas · jabón loza · vasos desechables
**Parrilla** — carbón · encendedores · papel aluminio

**Licor** — cerveza 4 und · aguardiente 200 ml · ron 150 ml · whisky 100 ml · vino 200 ml · hielo 1 kg · mezcladores 400 ml

Todo con su presentación de compra, para que el cálculo redondee a bolsas, libras y botellas reales.

---

## 8. Riesgos

| Riesgo | Impacto | Mitigación |
|---|---|---|
| D1 y Ara sin fuente de precios | Alto | Captura manual como camino principal, con histórico y fecha visible |
| Éxito bloquea el scraping | Medio | Timeout corto, degradación a manual, nunca romper la pantalla |
| Match de producto equivocado | Medio | El scraping propone candidatos, el humano confirma |
| Precios viejos | Medio | Se muestra la antigüedad de cada precio y se avisa si supera 30 días |
| Raciones mal calibradas | Bajo | Todas editables desde la UI, con override manual por ítem |
| Registro público abusado | Bajo | Los pendientes no cuentan en ningún cálculo hasta que un admin confirme |

---

## 9. Fuera de alcance (por ahora)

Votación de fincas · roles diferenciados · abonos parciales · fotos subidas ·
planeador de menú y recetas · sugerencia con IA · reparto por noches ·
huéspedes menores de edad · notificaciones por correo o WhatsApp · app móvil.

Nada de esto está bloqueado: el modelo de datos deja lugar para todo.


---

## 10. Lo que cambió durante la construcción

Tres correcciones al plan, todas por la misma razón: un dato que podía
desincronizarse o un número que podía mentir.

**La finca elegida no se guarda en `paseos`.** Se deriva del estado `elegida` en
`paseo_fincas`, con un índice único parcial. Ver §3.

**Las cantidades de mercado no se persisten.** Se derivan de los confirmados y
los días. Ver §3.

**El residuo del reparto se anota persona por persona.** La primera versión
reportaba "sobraron 4 pesos" cargándoselos al primero de la lista. Al probarlo
con seis personas se vio el problema: esos 4 pesos son *un peso a cada una de
las cuatro primeras*, no cuatro a una sola. La pantalla habría dicho «+4» junto
a alguien que puso 1 peso más. Ahora cada peso suelto se anota con su dueño.

Y un error que solo apareció al ejecutar:

**Las subconsultas correlacionadas dentro de un template `sql` de Drizzle no
sirven.** Drizzle escribe las columnas sin prefijo de tabla, así que
`where ${huespedes.paseoId} = ${paseos.id}` sale como `where "paseo_id" = "id"`
— la columna comparada consigo misma. El listado de paseos se reescribió con
`LEFT JOIN` y agregación, donde sí se califican los nombres. Lo detectó el test
de integración, no el typecheck: es SQL válido que compila y falla en ejecución.
