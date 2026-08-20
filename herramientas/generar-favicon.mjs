import { deflateSync } from 'node:zlib'
import { writeFileSync } from 'node:fs'

// Se ejecuta desde la raiz del proyecto: node herramientas/generar-favicon.mjs

/**
 * Genera los iconos del sitio dibujando los pixeles a mano.
 *
 * A 16 px un icono se dibuja, no se escala: rasterizar un SVG a ese tamano
 * reparte las lineas de 1 px entre dos filas de pixeles con antialiasing y el
 * resultado queda turbio. Aqui cada rectangulo cae en coordenadas enteras.
 *
 * El motivo es el pie de balance de un libro de contabilidad: tres barras de
 * anchos distintos (las cifras de una columna) y debajo la doble regla. Ver
 * _branding/TOKENS.md, seccion "La doble regla contable".
 */

// Verde de monte y papel, los mismos tokens de la marca convertidos a sRGB
const VERDE = [26, 71, 47]
const PAPEL = [239, 244, 225]

/**
 * Trazos en una retícula de 16, que es el tamaño crítico. Cada entrada es
 * [x, y, ancho, alto] y todas caen en enteros: a 16 px la retícula ES el
 * diseño, y los tamaños mayores se escalan desde ella.
 *
 * Las filas están elegidas para que a 16 px quede una fila de aire entre la
 * regla fina y la gruesa. Con la regla fina en 12 y la gruesa en 13 el gesto se
 * fusiona en un bloque de tres filas y deja de leerse como doble regla, que es
 * justamente lo que hace este icono.
 */
function trazos(u) {
  const p = (n) => Math.round(n * u)
  const REJILLA = [
    // Tres cifras de anchos distintos: una columna de un libro nunca es pareja
    [3, 2, 10, 2],
    [5, 5, 8, 2],
    [4, 8, 9, 2],
    // La doble regla: fina, una fila de aire, gruesa
    [3, 11, 10, 1],
    [3, 13, 10, 2]
  ]
  return REJILLA.map(([x, y, w, h]) => [p(x), p(y), p(w), p(h)])
}

function dibujar(lado) {
  const u = lado / 16
  const px = Buffer.alloc(lado * lado * 4)
  // Fondo verde, esquinas apenas redondeadas: un libro no tiene radio de 24 px
  const radio = Math.max(1, Math.round(lado * 0.14))
  for (let y = 0; y < lado; y++) {
    for (let x = 0; x < lado; x++) {
      const i = (y * lado + x) * 4
      const dentro = enRedondeado(x, y, lado, radio)
      px[i] = VERDE[0]
      px[i + 1] = VERDE[1]
      px[i + 2] = VERDE[2]
      px[i + 3] = dentro ? 255 : 0
    }
  }
  for (const [tx, ty, tw, th] of trazos(u)) {
    for (let y = ty; y < ty + th; y++) {
      for (let x = tx; x < tx + tw; x++) {
        if (x < 0 || y < 0 || x >= lado || y >= lado) continue
        const i = (y * lado + x) * 4
        px[i] = PAPEL[0]
        px[i + 1] = PAPEL[1]
        px[i + 2] = PAPEL[2]
        px[i + 3] = 255
      }
    }
  }
  return px
}

function enRedondeado(x, y, lado, r) {
  const esquinas = [
    [r, r], [lado - 1 - r, r], [r, lado - 1 - r], [lado - 1 - r, lado - 1 - r]
  ]
  const fueraX = x < r || x > lado - 1 - r
  const fueraY = y < r || y > lado - 1 - r
  if (!(fueraX && fueraY)) return true
  const [cx, cy] = esquinas.reduce(
    (mejor, c) => (dist(x, y, c) < dist(x, y, mejor) ? c : mejor),
    esquinas[0]
  )
  return dist(x, y, [cx, cy]) <= r + 0.5
}

const dist = (x, y, [cx, cy]) => Math.hypot(x - cx, y - cy)

/* ─────────────────── PNG a mano, sin dependencias ─────────────────── */

function crc32(buf) {
  let c = ~0
  for (const b of buf) {
    c ^= b
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1))
  }
  return ~c >>> 0
}

function trozo(tipo, datos) {
  const largo = Buffer.alloc(4)
  largo.writeUInt32BE(datos.length)
  const cuerpo = Buffer.concat([Buffer.from(tipo, 'ascii'), datos])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(cuerpo))
  return Buffer.concat([largo, cuerpo, crc])
}

function png(lado, px) {
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(lado, 0)
  ihdr.writeUInt32BE(lado, 4)
  ihdr[8] = 8 // bits por canal
  ihdr[9] = 6 // RGBA
  // Cada fila va precedida por su byte de filtro; 0 = sin filtro
  const crudo = Buffer.alloc(lado * (lado * 4 + 1))
  for (let y = 0; y < lado; y++) {
    crudo[y * (lado * 4 + 1)] = 0
    px.copy(crudo, y * (lado * 4 + 1) + 1, y * lado * 4, (y + 1) * lado * 4)
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    trozo('IHDR', ihdr),
    trozo('IDAT', deflateSync(crudo, { level: 9 })),
    trozo('IEND', Buffer.alloc(0))
  ])
}

/* ─────────────── ICO, que admite PNG adentro desde Vista ─────────────── */

function ico(imagenes) {
  const cabecera = Buffer.alloc(6)
  cabecera.writeUInt16LE(0, 0)
  cabecera.writeUInt16LE(1, 2) // tipo icono
  cabecera.writeUInt16LE(imagenes.length, 4)

  let desplazamiento = 6 + imagenes.length * 16
  const entradas = []
  for (const { lado, datos } of imagenes) {
    const e = Buffer.alloc(16)
    e[0] = lado >= 256 ? 0 : lado
    e[1] = lado >= 256 ? 0 : lado
    e[2] = 0 // colores de paleta
    e[4] = 1 // planos
    e.writeUInt16LE(32, 6) // bits por pixel
    e.writeUInt32BE(0, 8)
    e.writeUInt32LE(datos.length, 8)
    e.writeUInt32LE(desplazamiento, 12)
    entradas.push(e)
    desplazamiento += datos.length
  }
  return Buffer.concat([cabecera, ...entradas, ...imagenes.map((i) => i.datos)])
}

const tamanos = [16, 32, 48]
const imagenes = tamanos.map((lado) => ({ lado, datos: png(lado, dibujar(lado)) }))

writeFileSync('public/favicon.ico', ico(imagenes))
writeFileSync('public/apple-touch-icon.png', png(180, dibujar(180)))
writeFileSync('public/icono-512.png', png(512, dibujar(512)))

console.log('favicon.ico        ', tamanos.join('/'), 'px')
console.log('apple-touch-icon   180 px')
console.log('icono-512.png      512 px')
