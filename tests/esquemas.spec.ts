import { describe, expect, it } from 'vitest'
import {
  fincaActualizar,
  huespedActualizar,
  productoActualizar,
  vehiculoActualizar
} from '../server/utils/esquemas'

/**
 * Regresión de un bug de pérdida de datos.
 *
 * `.partial()` de Zod vuelve los campos opcionales, pero un `.default()` sigue
 * inyectándose cuando el campo no viene. Los esquemas de actualización se
 * construían con `.partial()` sobre los de creación, así que un PATCH con un
 * solo campo salía de Zod con todo lo demás en valores de fábrica, y el
 * `.set()` de Drizzle los escribía encima:
 *
 * - confirmar un huésped le borraba si toma licor y su restricción alimentaria
 * - editar un vehículo le ponía el gasto en cero
 * - editar una finca le cambiaba la modalidad de precio a 'total'
 * - editar un producto le quitaba la marca de "no cuenta para vegetarianos"
 *
 * Un esquema de actualización no puede tener defaults: lo que no se manda es lo
 * que no se quiere tocar.
 */
describe('los esquemas de actualización no inventan valores', () => {
  it('confirmar un huésped no toca sus preferencias de consumo', () => {
    const r = huespedActualizar.parse({ estado: 'confirmado' })
    expect(r).toEqual({ estado: 'confirmado' })
    expect(r).not.toHaveProperty('tomaLicor')
    expect(r).not.toHaveProperty('restriccion')
    expect(r).not.toHaveProperty('llegaPorSuCuenta')
  })

  it('marcar un pago no toca nada más', () => {
    expect(huespedActualizar.parse({ pagoRealizado: true })).toEqual({ pagoRealizado: true })
  })

  it('editar el gasto de un vehículo no borra los cupos, ni al revés', () => {
    expect(vehiculoActualizar.parse({ gastoTotal: 180000 })).toEqual({ gastoTotal: 180000 })
    expect(vehiculoActualizar.parse({ cupos: 4 })).toEqual({ cupos: 4 })
  })

  it('editar el nombre de una finca no le cambia la modalidad de precio', () => {
    const r = fincaActualizar.parse({ nombre: 'Finca La Palma' })
    expect(r).toEqual({ nombre: 'Finca La Palma' })
    expect(r).not.toHaveProperty('modalidadValor')
  })

  it('editar la ración de un producto no le quita la marca de vegetarianos', () => {
    const r = productoActualizar.parse({ racionPorPersonaDia: 120 })
    expect(r).toEqual({ racionPorPersonaDia: 120 })
    expect(r).not.toHaveProperty('excluyeVegetarianos')
  })

  it('un cuerpo vacío no produce ningún cambio', () => {
    for (const esquema of [huespedActualizar, fincaActualizar, productoActualizar, vehiculoActualizar]) {
      expect(esquema.parse({})).toEqual({})
    }
  })

  it('los valores que sí se mandan pasan intactos', () => {
    expect(
      huespedActualizar.parse({ estado: 'confirmado', tomaLicor: false, restriccion: 'vegano' })
    ).toEqual({ estado: 'confirmado', tomaLicor: false, restriccion: 'vegano' })
  })
})
