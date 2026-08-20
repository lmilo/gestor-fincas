# Layout — Gestor de Fincas

## Retícula

Contenedor máximo **1180 px**. Por encima de eso las tablas de comparación se
estiran tanto que el ojo pierde la fila.

Escala de espaciado, base 4 px: `4 · 8 · 12 · 16 · 24 · 32 · 48 · 64`.
Nada intermedio. Si un espacio "necesita" 20 px, el problema es otro.

## Estructura de la aplicación

```
┌──────────────────────────────────────────────────────────┐
│  Barra superior · 56 px · sticky                          │
│  Gestor de Fincas    [Paseos] [Fincas] [Productos]   ◐ ⏻ │
├──────────────────────────────────────────────────────────┤
│                                                           │
│  ┌─ Cabecera de paseo ─────────────────────────────────┐ │
│  │  Nombre del paseo              [estado]              │ │
│  │  12–14 dic · Finca La Palma · 14 de 18 confirmados   │ │
│  │  ─────────────────────────────────────────────────   │ │
│  │  Resumen  Fincas  Huéspedes  Mercado  Licor          │ │
│  │  Transporte  Liquidación                             │ │
│  └──────────────────────────────────────────────────────┘ │
│                                                           │
│  Contenido                                                │
│                                                           │
└──────────────────────────────────────────────────────────┘
```

La navegación es de **dos niveles y punto**: la app global arriba, el paseo
abierto en la cabecera. Nunca un tercer nivel de pestañas.

## La cabecera de paseo

Es el elemento más importante de la app. Está siempre visible dentro de un
paseo y responde sin hacer clic:

- **cuándo** es el paseo
- **dónde** — o "sin finca elegida", en terracota, si todavía no hay
- **cuánta gente** confirmada contra el cupo de la finca
- **cuánto le toca a cada uno** ahora mismo

Ese último número cambia cuando alguien se registra o cuando se agrega un
producto. Que se vea moverse es la mitad del valor del sistema.

## Tablas

Las tablas son el corazón de esta app, no un accesorio.

- Alto de fila **36 px**, texto a `--text-sm`
- Encabezado en `--sunken`, `--text-xs`, versalitas, sticky al hacer scroll
- Cifras a la **derecha**, siempre con `font-variant-numeric: tabular-nums`
- Texto a la izquierda
- Sin líneas verticales. Separación horizontal a `--line`, 1 px
- Fila de totales separada por `--line-strong` y en peso 600
- Al pasar el mouse, la fila entera va a `--sunken`

**Cantidad por paseo** — la columna *La cuenta da* muestra lo que sale de las
raciones y no se toca; *Comprar* es un campo editable con lo que de verdad se
lleva. Se escribe en presentaciones enteras (seis bolsas), no en la unidad de
medida (2 800 g), porque eso es lo que uno decide parado en el supermercado.
Cuando hay un valor escrito a mano, el campo se marca en terracota y ofrece
volver al cálculo: la referencia nunca se pierde de vista.

**Comparativa de precios** — una columna por tienda. La celda más barata de cada
fila lleva fondo `--primary-subtle` y peso 600. Las celdas sin dato muestran un
guión largo en `--ink-subtle` y un botón de captura manual al pasar por encima.
El total de una tienda con celdas vacías se rotula **parcial** y no compite
visualmente con los totales completos.

## Tarjetas

`--surface`, borde `--line` de 1 px, radio `--radius`, padding 20 px. Sin sombra
en reposo: la sombra se reserva para lo que flota de verdad (desplegables,
modales).

## Formularios

Etiqueta encima del campo, `--text-xs`, `--ink-muted`. Nunca placeholder como
etiqueta: desaparece justo cuando hace falta.

Campos a 36 px de alto, `--radius-sm`, borde `--line`. Al enfocar: borde
`--primary` y un anillo de 3 px en `--primary` al 20 %.

Errores debajo del campo, `--text-xs`, `--danger`, y el borde del campo pasa a
`--danger`. El mensaje dice qué pasó y qué hacer: *"El teléfono ya está
registrado en este paseo. Revisa si la persona ya se anotó."*

## Estados vacíos

Nunca una tabla con cero filas y nada más. Cada vacío dice qué falta y ofrece la
acción:

> **Todavía no hay fincas anotadas**
> Agrega las opciones que estén sonando y compará capacidad y precio.
> `[Agregar finca]`

Sin ilustraciones. Solo texto y el botón.

## Responsive

Un solo punto de quiebre real: **768 px**.

Por debajo:
- La navegación superior colapsa a un menú
- Las pestañas del paseo hacen scroll horizontal
- Las **comparativas** no se convierten en tarjetas: hacen scroll horizontal
  dentro de su contenedor. Convertir una comparativa de precios en tarjetas
  destruye justamente lo que se venía a hacer — comparar
- Las **listas de personas sí se apilan**. Huéspedes no es una comparativa: uno
  consulta a alguien, no cruza cinco columnas entre filas. Cada persona pasa a
  ser una tarjeta con su nombre, teléfono e insignias, y los controles crecen a
  ancho completo porque son objetivos de pulgar. El encabezado de columnas se
  esconde y las etiquetas viajan dentro de cada tarjeta ("Pagó" al lado del
  checkbox)
- Los teléfonos son enlaces `tel:` y hay atajo a WhatsApp: en un celular, un
  número que hay que transcribir a mano es un número inútil

El registro público (`/p/[token]`) se diseña **primero para móvil**: casi todo
el mundo lo va a abrir desde un link de WhatsApp en el teléfono.

## Accesibilidad

- Contraste mínimo AA en todo texto; los tokens de la tabla de `TOKENS.md` ya
  están verificados
- Foco visible siempre, nunca `outline: none` sin reemplazo
- El color nunca es el único portador de significado: los estados llevan texto,
  la celda más barata lleva peso además de fondo
- Objetivos táctiles de 44 px en el formulario público
- `prefers-reduced-motion` anula todas las transiciones
