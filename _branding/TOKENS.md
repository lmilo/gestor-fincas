# Tokens — Gestor de Fincas

Fuente de verdad: `app/assets/css/main.css`. Este documento explica **por qué**
cada token vale lo que vale; el CSS solo dice cuánto.

Todo el color va en **OKLCH**.

**Los dos modos no son el mismo color con la luz apagada.** Son dos materiales.
Claro es papel de contabilidad: oliva pálido, matiz ~122. Oscuro es pizarra de
monte al anochecer: verde-azulado, matiz ~200. Solo el verde de acción se queda
anclado en ~152 en ambos, porque es la identidad y no el sustrato.

Derivar el dark bajando la `L` del light fue el error de la primera versión: con
el papel en matiz naranja, bajar la luminancia da marrón lodo, y para que ese
mismo naranja no se viera amarillento en claro había que matarle el croma, lo
que dejaba un blanco lavado. Las dos quejas eran el mismo error.

**Verificación.** `node verificar-paleta.mjs` calcula el contraste WCAG real de
los 40 pares que ocurren en pantalla y comprueba que ningún token se salga de la
gama sRGB. Un token que *parece* accesible no lo es, y uno fuera de gama lo
recorta el navegador a un color que nadie eligió. Correrlo es obligatorio al
tocar cualquier valor de esta página.

---

## Superficies

| Token | Claro | Oscuro | Uso |
|---|---|---|---|
| `--paper` | `oklch(0.945 0.024 122)` | `oklch(0.208 0.024 200)` | Fondo de página |
| `--surface` | `oklch(0.982 0.013 120)` | `oklch(0.248 0.024 200)` | Tarjetas y tablas |
| `--sunken` | `oklch(0.925 0.028 121)` | `oklch(0.178 0.02 200)` | Encabezados de tabla, campos, zonas hundidas |

**La jerarquía va al revés de lo intuitivo.** En claro, el fondo de página es el
más oscuro de los tres, como la mesa, y las superficies de contenido son más
claras, como la hoja encima. Así la tabla flota en vez de disolverse en el fondo.

**El croma del papel tiene una ventana estrecha.** A 0.016 el tinte no se
percibe y el ojo lee "blanco lavado". A 0.038 se pasa a verde pistacho. 0.024 es
el punto donde se lee papel. Se probó en pantalla, no se calculó.

**En oscuro la luminancia también tiene piso.** A `L 0.185` el tinte se pierde y
queda negro, que es el otro extremo del mismo error que el marrón. `0.208` se lee
pizarra.

## Tinta

| Token | Claro | Oscuro | Uso |
|---|---|---|---|
| `--ink` | `oklch(0.245 0.03 145)` | `oklch(0.945 0.012 190)` | Texto principal. Verde-negro, nunca negro puro. 13.9:1 sobre el papel |
| `--ink-muted` | `oklch(0.47 0.026 145)` | `oklch(0.755 0.018 192)` | Etiquetas, texto secundario. 5.9:1 sobre el papel |
| `--ink-subtle` | `oklch(0.598 0.022 142)` | `oklch(0.635 0.018 192)` | Metadatos, marcas de tiempo. Solo texto no esencial |

## Líneas

| Token | Claro | Oscuro | Uso |
|---|---|---|---|
| `--line` | `oklch(0.872 0.026 124)` | `oklch(0.335 0.024 200)` | Borde por defecto de todo |
| `--line-strong` | `oklch(0.615 0.034 138)` | `oklch(0.555 0.032 200)` | Separador con peso: cierre de tabla, fila de totales |

## Acción — verde de monte

`--primary` es el único color de acción. Todo botón primario, todo enlace, todo
foco. No hay un segundo color de acción compitiendo.

| Token | Claro | Oscuro |
|---|---|---|
| `--primary` | `oklch(0.44 0.105 152)` | `oklch(0.785 0.135 155)` |
| `--primary-hover` | `oklch(0.375 0.098 152)` | `oklch(0.85 0.12 155)` |
| `--primary-fg` | `oklch(0.985 0.014 130)` | `oklch(0.175 0.028 175)` |
| `--primary-subtle` | `oklch(0.93 0.045 148)` | `oklch(0.325 0.055 165)` |
| `--primary-subtle-fg` | `oklch(0.345 0.088 152)` | `oklch(0.855 0.105 155)` |

Contraste verificado: texto sobre botón primario, 7.1:1 en claro y 10.1:1 en
oscuro. La celda más barata (`--primary-subtle-fg` sobre `--primary-subtle`),
9.2:1 y 8.8:1.

## Atención — terracota

No es "error". Es **lo que hay que mirar**: un precio de hace dos meses, una
tienda sin dato, un paseo sin finca elegida.

| Token | Claro | Oscuro |
|---|---|---|
| `--warning` | `oklch(0.575 0.13 48)` | `oklch(0.795 0.13 58)` |
| `--warning-subtle` | `oklch(0.945 0.034 72)` | `oklch(0.325 0.04 76)` |
| `--warning-subtle-fg` | `oklch(0.425 0.115 44)` | `oklch(0.865 0.091 62)` |

**El acento cálido solo funciona mientras sea escaso.** En la primera versión, un
concepto sin precios teñía su cifra entera de terracota: con tres conceptos
incompletos la banda de balance quedaba con tres cifras naranjas y el color
dejaba de significar algo. Ahora tiñe la nota, no la cifra.

**Los bloques de aviso se resuelven distinto en cada modo** (clase `.aviso`).
Sobre papel, un fondo de terracota pálido se separa solo. Sobre pizarra ese mismo
tinte da lodo, así que ahí el bloque toma la superficie normal y lo que señala es
el borde.

## Peligro y confirmación

| Token | Claro | Oscuro | Uso |
|---|---|---|---|
| `--danger` | `oklch(0.505 0.165 28)` | `oklch(0.735 0.14 32)` | Borrar, rechazar |
| `--success` | `oklch(0.485 0.095 158)` | `oklch(0.765 0.105 158)` | Pagó, confirmado, comprado |

`--danger` y `--primary` están a más de 100° de matiz: nadie va a confundir
borrar con guardar, ni siquiera en daltonismo deutan.

## Tiendas

Un matiz por tienda para leer la comparativa de un vistazo. Se acercan a la
marca real de cada cadena sin copiarla, y se separan lo suficiente en matiz para
distinguirse sin depender solo del color (siempre van con su nombre al lado).

| Token | Claro | Oscuro | Tienda |
|---|---|---|---|
| `--tienda-d1` | `oklch(0.52 0.18 26)` | `oklch(0.715 0.155 28)` | D1, rojo |
| `--tienda-ara` | `oklch(0.49 0.165 330)` | `oklch(0.735 0.135 330)` | Ara, magenta |
| `--tienda-exito` | `oklch(0.56 0.114 88)` | `oklch(0.795 0.13 90)` | Éxito, ámbar |

Separados más de 40° de matiz entre sí, y el ámbar de Éxito a 88° para no
confundirse con el terracota de atención, que vive en 48°.

**Regla dura:** el color de tienda nunca es el único portador de información. La
columna más barata se marca además con un signo y con peso tipográfico.

## Tipografía

```
--font-display : 'Fraunces', Georgia, serif
--font-sans    : 'Archivo', ui-sans-serif, system-ui, sans-serif
--font-mono    : ui-monospace, Menlo, monospace   ← sin fuente web
```

**Archivo y no Instrument Sans.** Instrument Sans es la grotesca neutra por
defecto de todo el mundo; Archivo tiene más estructura y aguanta mejor el tamaño
de tabla.

**Sin fuente mono cargada.** JetBrains Mono es el mono por defecto de cualquier
proyecto generado, y aquí no aportaba nada: los libros de contabilidad no usan
mono, usan la misma letra con cifras alineadas. El stack del sistema cubre los
tokens y los códigos, y son tres peticiones menos.

**Fraunces no entra en cifras ni en etiquetas.** Solo en títulos de página y
nombres de paseo. Una serif con eje *wonk* en un número de plata es rareza sin
propósito: el número tiene que leerse de una, no tener personalidad. La clase
`.cifra` es Archivo en peso 600 con `tabular-nums`; la jerarquía la hacen el peso
y la escala.

Escala de interfaz, pasos finos para densidad de tabla:

| Token | px | Uso |
|---|---|---|
| `--text-2xs` | 11 | Marcas de tiempo, "hace 3 días" |
| `--text-xs` | 12 | Etiquetas de campo, insignias |
| `--text-sm` | 13 | Base de tabla |
| `--text-base` | 15 | Cuerpo |

Escala editorial, razón ~1.26, solo para Fraunces:

| Token | px |
|---|---|
| `--text-lg` | 20 |
| `--text-xl` | 25 |
| `--text-2xl` | 32 |
| `--text-3xl` | 40 |

## Radio, sombra, movimiento

```
--radius-sm : 4px    campos, insignias
--radius    : 8px    tarjetas, botones
--radius-lg : 12px   modales, paneles

--dur-fast  : 120ms  hover, foco
--dur       : 180ms  desplegables, transiciones de estado
--dur-slow  : 260ms  modales

--ease-out    : cubic-bezier(0.16, 1, 0.3, 1)
--ease-in-out : cubic-bezier(0.65, 0, 0.35, 1)
```

Todo se anula bajo `prefers-reduced-motion`.

## Cómo se usan

En Tailwind, vía `@theme inline`: `bg-paper`, `text-ink-muted`, `border-line`,
`bg-primary`, `text-warning-subtle-fg`.

**Nunca** se escribe un color a mano en un componente. Si hace falta un color que
no existe, se agrega como token aquí y en `main.css`, no se improvisa en el sitio.


---

## La doble regla contable

```css
.regla-total {
  border-top: 1px solid var(--line-strong);
  box-shadow: inset 0 3px 0 -2px var(--line-strong);
}
```

Una línea fina, un pelo de aire, una gruesa. Es el gesto que llevan los libros de
contabilidad desde hace siglo y medio para decir "esto es definitivo, no sigue
sumando". Va en la fila de totales de mercado, licor y liquidación, y en el pie de
la banda de balance. Cuesta dos declaraciones de CSS y hace un trabajo que ningún
borde de 2px hace.

## Lo que se quitó, y por qué

**Las filas de cuatro tarjetas-métrica.** Un número grande con una etiqueta chica,
repetido cuatro veces en cajas idénticas, es el patrón de dashboard por defecto y
además miente sobre la jerarquía: hacía ver «Recaudado» tan importante como el
costo total. Lo reemplaza `BandaBalance`, donde los conceptos suman hacia un
cierre, que es lo que de verdad pasa con la plata.

**Las barras de scroll redibujadas.** Reinventar un affordance que el sistema ya
resuelve solo produce extrañeza. Se tematizan con `scrollbar-color` y nada más.

**El `accent-color` de los checkboxes estaba roto.** `accent-[--primary]` compila
a `accent-color: --primary`, que es inválido, así que el navegador caía a su azul
por defecto: el detalle menos diseñado de toda la app estaba en el formulario que
más gente iba a ver. Va `accent-primary`, que sí resuelve contra `@theme inline`.

---

## La doble regla contable

```css
.regla-total {
  border-top: 1px solid var(--line-strong);
  box-shadow: inset 0 3px 0 -2px var(--line-strong);
}
```

Una línea fina, un pelo de aire, una gruesa. Es el gesto que llevan los libros de
contabilidad desde hace siglo y medio para decir "esto es definitivo, no sigue
sumando". Va en la fila de totales de mercado, licor y liquidación, y en el pie de
la banda de balance. Cuesta dos declaraciones de CSS y hace un trabajo que ningún
borde de 2 px hace.

## Lo que se quitó, y por qué

**Las filas de cuatro tarjetas-métrica.** Un número grande con una etiqueta
chica, repetido cuatro veces en cajas idénticas, es el patrón de dashboard por
defecto y además mentía sobre la jerarquía: hacía ver «Recaudado» tan importante
como el costo total. Lo reemplaza `BandaBalance`, donde los conceptos suman hacia
un cierre, que es lo que de verdad pasa con la plata.

**Las barras de scroll redibujadas.** Reinventar un affordance que el sistema ya
resuelve solo produce extrañeza. Se tematizan con `scrollbar-color` y nada más.
La única excepción es `.scroll-limpio` en la fila de pestañas, donde la barra
dentro de una tira de 40 px es ruido y el desplazamiento sigue funcionando.

**El count-up de la cifra al confirmar gente.** Ver `MOODBOARD.md`: un número de
plata corriendo estorba justo cuando uno quiere leerlo, y cuando alguien se
confirma estás en otra pestaña. La señal de estado quedó en el destello de fila.

## Un error que vale la pena recordar

`accent-[--primary]` compila a `accent-color: --primary`, que es inválido, así que
el navegador caía a su azul por defecto. El detalle menos diseñado de toda la app
estaba en el formulario que más gente va a abrir. Va `accent-primary`, que sí
resuelve contra `@theme inline`.

La lección general: una variable CSS cruda entre corchetes de Tailwind no siempre
falla ruidosamente. A veces produce CSS válido pero sin efecto, y el resultado se
ve como una decisión de diseño que nadie tomó.
