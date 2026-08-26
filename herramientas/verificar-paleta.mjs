import { contraste, fueraDeGama } from './contraste.mjs'

const CLARO = {
  paper:        [0.918, 0.052,  88],
  surface:      [0.962, 0.038,  90],
  sunken:       [0.893, 0.062,  86],
  ink:          [0.255, 0.035,  70],
  inkMuted:     [0.465, 0.032,  72],
  inkSubtle:    [0.585, 0.028,  75],
  inkPlace:     [0.490, 0.032,  75],
  line:         [0.858, 0.045,  84],
  lineStrong:   [0.605, 0.050,  78],
  primary:      [0.440, 0.105, 152],
  primaryFg:    [0.985, 0.014, 130],
  primarySub:   [0.912, 0.068, 150],
  primarySubFg: [0.345, 0.088, 152],
  warning:      [0.552, 0.148,  38],
  warnSub:      [0.918, 0.048,  52],
  warnSubFg:    [0.408, 0.128,  36],
  danger:       [0.500, 0.175, 26],
  dangerSub:    [0.916, 0.042,  24],
  dangerSubFg:  [0.415, 0.155, 26],
  success:      [0.470, 0.105, 160],
  successSub:   [0.915, 0.070, 162],
  successSubFg: [0.360, 0.082, 160],
  d1:           [0.520, 0.180, 26],
  ara:          [0.490, 0.165, 330],
  exito:        [0.560, 0.114, 88]
}

const OSCURO = {
  paper:        [0.212, 0.024, 200],
  surface:      [0.243, 0.024, 200],
  sunken:       [0.184, 0.020, 200],
  ink:          [0.945, 0.012, 190],
  inkMuted:     [0.755, 0.018, 192],
  inkSubtle:    [0.635, 0.018, 192],
  inkPlace:     [0.635, 0.018, 192],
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
  // Los campos de texto se hunden en la arcilla y por eso van sobre `sunken`,
  // no sobre `surface`. El placeholder es texto que hay que leer: 4.5, no 3.
  ['inkPlace', 'sunken', 4.5, 'placeholder de campo'],
  ['ink', 'sunken', 4.5, 'texto escrito en un campo'],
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
