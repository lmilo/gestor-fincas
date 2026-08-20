/** Utilidades de presentacion que usan por igual el cliente y el servidor. */

const PESOS = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0
})

const NUMERO = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 2 })

/** $ 1.250.000 — sin decimales, que en pesos nunca aportan nada */
export function pesos(valor: number | null | undefined): string {
  if (valor === null || valor === undefined || Number.isNaN(valor)) return '—'
  return PESOS.format(Math.round(valor))
}

export function numero(valor: number | null | undefined, decimales = 2): string {
  if (valor === null || valor === undefined || Number.isNaN(valor)) return '—'
  return new Intl.NumberFormat('es-CO', { maximumFractionDigits: decimales }).format(valor)
}

/** 2800 g -> "2,8 kg"; 1500 ml -> "1,5 L"; 6 unidad -> "6 und" */
export function cantidad(valor: number, unidad: 'g' | 'ml' | 'unidad'): string {
  if (unidad === 'unidad') return `${NUMERO.format(valor)} und`
  if (unidad === 'g') {
    return valor >= 1000 ? `${NUMERO.format(valor / 1000)} kg` : `${NUMERO.format(valor)} g`
  }
  return valor >= 1000 ? `${NUMERO.format(valor / 1000)} L` : `${NUMERO.format(valor)} ml`
}

const MESES = [
  'ene', 'feb', 'mar', 'abr', 'may', 'jun',
  'jul', 'ago', 'sep', 'oct', 'nov', 'dic'
]

/** Lee 'YYYY-MM-DD' como fecha local: `new Date(iso)` la interpretaria en UTC */
export function fechaDesdeIso(iso: string): Date {
  const [a, m, d] = iso.split('-').map(Number)
  return new Date(a!, (m ?? 1) - 1, d ?? 1)
}

/** '2026-12-12' -> "12 dic 2026" */
export function fechaCorta(iso: string | null | undefined): string {
  if (!iso) return '—'
  const f = fechaDesdeIso(iso.slice(0, 10))
  return `${f.getDate()} ${MESES[f.getMonth()]} ${f.getFullYear()}`
}

/** Un solo rango legible: "12–14 dic 2026", "28 nov – 2 dic 2026" */
export function rangoFechas(inicio: string, fin: string): string {
  const a = fechaDesdeIso(inicio.slice(0, 10))
  const b = fechaDesdeIso(fin.slice(0, 10))
  const mismoAno = a.getFullYear() === b.getFullYear()
  const mismoMes = mismoAno && a.getMonth() === b.getMonth()
  if (mismoMes) return `${a.getDate()}–${b.getDate()} ${MESES[b.getMonth()]} ${b.getFullYear()}`
  if (mismoAno) {
    return `${a.getDate()} ${MESES[a.getMonth()]} – ${b.getDate()} ${MESES[b.getMonth()]} ${b.getFullYear()}`
  }
  return `${fechaCorta(inicio)} – ${fechaCorta(fin)}`
}

export function noches(inicio: string, fin: string): number {
  const a = fechaDesdeIso(inicio.slice(0, 10)).getTime()
  const b = fechaDesdeIso(fin.slice(0, 10)).getTime()
  return Math.max(0, Math.round((b - a) / 86_400_000))
}

/**
 * "hoy", "hace 3 días", "hace 2 meses". Un precio es cierto el dia que se
 * capturo, y la interfaz lo dice siempre — ver _branding/BRAND.md, principio 3.
 */
export function haceCuanto(fecha: string | Date | null | undefined, ahora = new Date()): string {
  if (!fecha) return 'nunca'
  const d = typeof fecha === 'string' ? new Date(fecha) : fecha
  const dias = Math.floor((ahora.getTime() - d.getTime()) / 86_400_000)
  if (dias <= 0) return 'hoy'
  if (dias === 1) return 'ayer'
  if (dias < 30) return `hace ${dias} días`
  const meses = Math.floor(dias / 30)
  if (meses === 1) return 'hace 1 mes'
  if (meses < 12) return `hace ${meses} meses`
  const anos = Math.floor(meses / 12)
  return anos === 1 ? 'hace 1 año' : `hace ${anos} años`
}

/** Un precio de mas de 30 dias se marca como viejo en la interfaz */
export const DIAS_PRECIO_VIEJO = 30

export function precioEstaViejo(capturadoEn: string | Date, ahora = new Date()): boolean {
  const d = typeof capturadoEn === 'string' ? new Date(capturadoEn) : capturadoEn
  return (ahora.getTime() - d.getTime()) / 86_400_000 > DIAS_PRECIO_VIEJO
}
