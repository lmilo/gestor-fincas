# Herramientas

Scripts de un solo propósito que no forman parte de la aplicación. Se ejecutan a
mano desde la raíz del proyecto.

## `verificar-paleta.mjs`

```bash
node herramientas/verificar-paleta.mjs
```

Calcula el contraste WCAG real de los 40 pares de color que ocurren en pantalla
y comprueba que ningún token se salga de la gama sRGB.

**Correrlo es obligatorio al tocar cualquier valor de color de
`app/assets/css/main.css`.** Un token que *parece* accesible no lo es, y uno
fuera de gama lo recorta el navegador a un color que nadie eligió.

Los pares están declarados en el propio script, en una lista que dice para qué
sirve cada uno: si agregas un color, agrega también su par.

## `generar-favicon.mjs`

```bash
node herramientas/generar-favicon.mjs
```

Escribe `public/favicon.ico` (16, 32 y 48 px), `public/apple-touch-icon.png`
(180 px) e `public/icono-512.png`.

Dibuja los píxeles a mano, sin dependencias: a 16 px un icono se dibuja, no se
escala. Rasterizar un vector a ese tamaño reparte las líneas de 1 px entre dos
filas con antialiasing y el dibujo queda turbio.

**Si cambias el diseño, cambia también `public/favicon.svg`**, que describe el
mismo dibujo para los navegadores que soportan SVG. La retícula de 16 está en la
constante `REJILLA` y ambos archivos deben coincidir.

Para ver cómo queda a 16 px sin abrir un editor, el script de arriba imprime la
retícula como texto en la terminal.
