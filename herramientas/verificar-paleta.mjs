import { contraste, fueraDeGama } from './contraste.mjs'

const CLARO = {
  paper:        [0.945, 0.024, 122],
  surface:      [0.982, 0.013, 120],
  sunken:       [0.925, 0.028, 121],
  ink:          [0.245, 0.030, 145],
  inkMuted:     [0.470, 0.026, 145],
  inkSubtle:    [0.598, 0.022, 142],
  line:         [0.872, 0.026, 124],
  lineStrong:   [0.615, 0.034, 138],
  primary:      [0.440, 0.105, 152],
  primaryFg:    [0.985, 0.014, 130],
  primarySub:   [0.930, 0.045, 148],
  primarySubFg: [0.345, 0.088, 152],
  warning:      [0.575, 0.130, 48],
  warnSub:      [0.945, 0.034, 72],
  warnSubFg:    [0.425, 0.115, 44],
  danger:       [0.500, 0.175, 26],
  dangerSub:    [0.945, 0.027, 30],
  dangerSubFg:  [0.415, 0.155, 26],
  success:      [0.470, 0.105, 160],
  successSub:   [0.938, 0.048, 160],
  successSubFg: [0.360, 0.082, 160],
  d1:           [0.520, 0.180, 26],
  ara:          [0.490, 0.165, 330],
  exito:        [0.560, 0.114, 88]
}

const OSCURO = {
  paper:        [0.208, 0.024, 200],
  surface:      [0.248, 0.024, 200],
  sunken:       [0.178, 0.020, 200],
  ink:          [0.945, 0.012, 190],
  inkMuted:     [0.755, 0.018, 192],
  inkSubtle:    [0.635, 0.018, 192],
  line:         [0.335, 0.024, 200],
  lineStrong:   [0.555, 0.032, 200],
  primary:      [0.785, 0.135, 155],
  primaryFg:    [0.175, 0.028, 175],
  primarySub:   [0.325, 0.055, 165],
  primarySubFg: [0.855, 0.105, 155],
  warning:      [0.795, 0.130, 58],
  warnSub:      [0.325, 0.040, 76],
  warnSubFg:    [0.865, 0.091, 62],
  danger:       [0.735, 0.150, 30],
  dangerSub:    [0.315, 0.055, 24],
  dangerSubFg:  [0.850, 0.082, 34],
  success:      [0.790, 0.130, 160],
  successSub:   [0.315, 0.055, 162],
  successSubFg: [0.865, 0.105, 160],
  d1:           [0.715, 0.155, 28],
  ara:          [0.735, 0.135, 330],
  exito:        [0.795, 0.130, 90]
}

// Pares que de verdad ocurren en pantalla, no combinaciones teóricas
const PARES = [
  ['ink', 'paper', 4.5, 'texto de cuerpo'],
  ['ink', 'surface', 4.5, 'texto en tarjeta'],
  ['ink', 'sunken', 4.5, 'texto en encabezado de tabla'],
  ['inkMuted', 'paper', 4.5, 'texto secundario'],
  ['inkMuted', 'surface', 4.5, 'etiqueta en tarjeta'],
  ['inkMuted', 'sunken', 4.5, 'encabezado de tabla'],
  ['inkSubtle', 'surface', 3.0, 'metadato (no esencial)'],
  ['primary', 'paper', 3.0, 'enlace / borde de foco'],
  ['primaryFg', 'primary', 4.5, 'texto en botón primario'],
  ['primarySubFg', 'primarySub', 4.5, 'celda más barata'],
  ['warnSubFg', 'warnSub', 4.5, 'aviso'],
  ['warnSubFg', 'surface', 4.5, 'aviso sobre superficie'],
  ['dangerSubFg', 'dangerSub', 4.5, 'error'],
  ['successSubFg', 'successSub', 4.5, 'confirmado'],
  ['danger', 'surface', 4.5, 'texto de peligro'],
  ['warning', 'surface', 3.0, 'ícono de atención'],
  ['d1', 'sunken', 3.0, 'encabezado tienda D1'],
  ['ara', 'sunken', 3.0, 'encabezado tienda Ara'],
  ['exito', 'sunken', 3.0, 'encabezado tienda Éxito'],
  ['lineStrong', 'surface', 3.0, 'regla de totales']
]

let fallos = 0
for (const [nombre, tema] of [['CLARO', CLARO], ['OSCURO', OSCURO]]) {
  console.log(`\n─── ${nombre} ───`)
  for (const [k, v] of Object.entries(tema)) {
    if (fueraDeGama(...v)) { console.log(`  ⚠ ${k} fuera de gama sRGB`); fallos++ }
  }
  for (const [a, b, min, uso] of PARES) {
    const c = contraste(tema[a], tema[b])
    const ok = c >= min
    if (!ok) fallos++
    console.log(`  ${ok ? '✓' : '✗'} ${(a + ' / ' + b).padEnd(26)} ${c.toFixed(2).padStart(6)}:1  (min ${min})  ${uso}`)
  }
}
console.log(fallos ? `\n${fallos} FALLOS` : '\nTodo pasa')
