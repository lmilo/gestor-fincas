# Marca — Gestor de Fincas

## Qué es esto

Una herramienta para que un grupo de amigos organice un paseo de finca sin que
la plata se vuelva un problema. No es software corporativo y no debe parecerlo.
Tampoco es una app de fiesta: la gente entra aquí a decidir cuánto pone cada
quien, y eso exige que los números se lean bien y que nadie desconfíe de ellos.

## Posición

**Un cuaderno de campo, no un panel de control.**

La referencia no es un dashboard de SaaS: es la libreta donde alguien anota a
mano cuánta gente va, qué falta comprar y quién ya pagó. Papel con temperatura,
tinta café, líneas finas, cifras alineadas. La calidez viene del material —
papel, madera, monte — no de colores saturados ni de ilustraciones.

## Principios

**1. El número manda.**
Toda pantalla de esta app existe para responder una pregunta con una cifra:
cuánta gente, cuántas bolsas de arroz, cuánto le toca a cada uno. La cifra va
grande, alineada y sin adornos alrededor que compitan con ella.

**2. Cálido sin ser blando.**
Cremas y verdes de monte, no blanco clínico. Pero los bordes son finos y la
retícula es estricta: la calidez está en el color, la confianza está en el rigor.

**3. Nada se afirma sin fecha.**
Un precio de mercado es cierto el día que se capturó. La interfaz siempre dice
cuándo, y avisa cuando el dato ya está viejo. Un número sin procedencia es peor
que ningún número.

**4. Lo incompleto se ve incompleto.**
Si faltan precios en una tienda, su total se marca como parcial. Nunca se
compara un total completo contra uno con huecos: eso hace tomar malas
decisiones con cara de dato duro.

**5. Español de Colombia, sin solemnidad.**
"Cuánto le toca a cada uno", no "distribución prorrateada de costos". La app
habla como habla el grupo de WhatsApp donde se organiza el paseo.

## Voz

| En vez de | Decimos |
|---|---|
| "No se encontraron registros" | "Todavía no hay fincas anotadas" |
| "Operación exitosa" | "Listo" |
| "Usuario no autorizado" | "Necesitás entrar para ver esto" |
| "Distribución de costos" | "Cuánto le toca a cada uno" |
| "Confirmar eliminación" | "¿Borro esta finca?" |
| "Datos insuficientes" | "Falta el precio en D1 y en Ara" |

Nunca signos de admiración. Nunca felicitar al usuario por hacer una tarea
normal. Los errores dicen qué pasó y qué hacer, en ese orden.

## Tipografía

| Rol | Fuente | Por qué |
|---|---|---|
| Display | **Fraunces** | Serif con ejes ópticos y un *wonk* deliberado. Tiene la irregularidad cálida de algo impreso, no de algo generado. Solo en títulos y cifras grandes |
| Interfaz | **Instrument Sans** | Neutra pero con algo de humanidad en las terminaciones. Aguanta densidad sin volverse plana |
| Cifras | **JetBrains Mono** | Solo donde los dígitos deben alinearse columna a columna: precios, totales, cantidades |

Fraunces nunca se usa por debajo de 20 px ni en párrafos largos: a tamaño de
interfaz sus detalles se convierten en ruido.

## Color

El verde de monte es el color de acción. El terracota es el color de atención —
lo que falta, lo que está viejo, lo que hay que mirar. El resto es papel y tinta.

Ninguna decisión de color se toma con un hex escrito a mano: todo entra por los
tokens de `TOKENS.md`.

## Lo que esta marca no hace

- No usa emojis en la interfaz.
- No usa ilustraciones de fincas, palmeras ni hamacas.
- No usa degradados de color.
- No celebra. Informa.
- No usa fotos de stock.
