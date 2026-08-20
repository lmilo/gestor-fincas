# Moodboard — Gestor de Fincas

## La imagen mental

Una libreta de tapa dura sobre una mesa de madera, en una finca de tierra
templada, un viernes por la noche. Alguien anotando quién va, qué falta comprar
y quién ya consignó. La luz es cálida. El papel no es blanco.

Eso es lo que la app tiene que sentirse. No una app de viajes, no un dashboard.

## Referencias

**Cuadernos de campo y libros de contabilidad.** Reglones finos, columnas
alineadas, cifras a la derecha, una línea más gruesa para los totales. La
autoridad viene del rigor de la retícula, no de la decoración.

**Papel crema, no blanco.** Un fondo `oklch(0.981 0.011 82)` en vez de blanco
puro. La diferencia es casi imperceptible mirándola, y muy perceptible después
de veinte minutos en pantalla.

**Fraunces con `wonk` activo.** El eje *wonk* de Fraunces mete irregularidades
deliberadas en algunas letras. A tamaño de titular se lee como algo tipografiado
por alguien, no generado por algo. Es el único gesto no funcional de toda la
marca, y por eso se usa poco.

**Verde de monte, no verde de éxito.** El verde de esta app es el de la
cordillera al fondo — desaturado, oscuro, terroso — no el verde brillante de
"operación completada".

## Textura

Un grano de ruido fijo al 2.5 % sobre el fondo, generado con `feTurbulence` en
un SVG embebido. No se ve; se siente. Rompe la planitud del color sólido sin
cargar una sola imagen y sin costar una petición.

En modo oscuro sube a 3.5 %: sobre superficies oscuras el mismo ruido se
percibe menos.

## Densidad

Denso, pero con aire donde importa.

Las tablas van apretadas — 36 px de fila — porque comparar catorce productos
entre tres tiendas exige verlos juntos. Alrededor de las tablas hay aire
generoso, 32 y 48 px, para que el bloque denso se lea como un objeto y no como
una pared.

## Movimiento

Casi nada.

- Hover de fila: 120 ms
- Desplegables y cambios de estado: 180 ms, `ease-out`
- Modales: 260 ms

**Una sola excepción:** la fila que acaba de cambiar de estado — se marcó un
pago, se confirmó a alguien — destella una vez en verde y se apaga en 420 ms.
Ocurre donde el ojo ya está mirando, y contesta "sí, quedó" sin un toast.

Aquí hubo una idea descartada que vale la pena dejar anotada: la cifra de
*cuánto le toca a cada uno* iba a hacer una transición de conteo al cambiar.
Se cayó por dos razones. Una, un número de plata corriendo estorba justo cuando
uno quiere leerlo. Dos, cuando alguien se confirma estás en la pestaña de
huéspedes, no mirando la cifra: la animación se ejecutaría para nadie. Motion
decorativo disfrazado de indicación de estado.

Nada más se anima. Sin entradas escalonadas, sin skeletons rebotando, sin
confeti al confirmar un pago.

## Lo que no queremos

- Hero con foto de finca
- Iconos de palmera, hamaca, sombrero vueltiao
- Verde lima y naranja saturados
- Bordes redondeados de 24 px
- Degradados
- Emojis en la interfaz
- "¡Listo! 🎉"

## Prueba de olfato

Si una pantalla de esta app apareciera en una presentación al lado de una libreta
de contabilidad escaneada, deberían verse de la misma familia. Si se ve más cerca
de una app de reservas de hotel, algo se salió del carril.
