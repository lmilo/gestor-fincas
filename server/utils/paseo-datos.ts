import { and, asc, desc, eq, sql } from 'drizzle-orm'
import { calcularItem, costearItem, evaluarPresupuesto, resumirLista } from './calculo'
import type { HuespedCalculo, ItemCalculo, VehiculoCalculo } from './calculo'

/**
 * Reune de la base todo lo que el motor de calculo necesita.
 *
 * El motor es puro y no sabe de SQL; este archivo es el unico puente entre los
 * dos. Asi el calculo se prueba con objetos en memoria, sin levantar Postgres.
 */

export async function cargarPaseo(paseoId: number) {
  const db = useDb()
  const [paseo] = await db.select().from(paseos).where(eq(paseos.id, paseoId)).limit(1)
  if (!paseo) noEncontrado('ese paseo')
  return paseo
}

export async function cargarGente(paseoId: number): Promise<HuespedCalculo[]> {
  return useDb()
    .select({
      id: huespedes.id,
      nombreCompleto: huespedes.nombreCompleto,
      estado: huespedes.estado,
      tomaLicor: huespedes.tomaLicor,
      restriccion: huespedes.restriccion,
      llegaPorSuCuenta: huespedes.llegaPorSuCuenta,
      pagoRealizado: huespedes.pagoRealizado
    })
    .from(huespedes)
    .where(eq(huespedes.paseoId, paseoId))
}

export async function cargarTiendas() {
  return useDb().select().from(tiendas).where(eq(tiendas.activa, true)).orderBy(asc(tiendas.orden))
}

/** Items de la lista de compra de un tipo, con el precio vigente por tienda */
export async function cargarItems(paseoId: number, tipo: 'mercado' | 'licor'): Promise<ItemCalculo[]> {
  const db = useDb()

  const filas = await db
    .select({
      id: paseoItems.id,
      cantidadOverride: paseoItems.cantidadOverride,
      tiendaElegidaId: paseoItems.tiendaElegidaId,
      comprado: paseoItems.comprado,
      producto: {
        id: productos.id,
        nombre: productos.nombre,
        tipo: productos.tipo,
        categoria: productos.categoria,
        unidadMedida: productos.unidadMedida,
        racionPorPersonaDia: productos.racionPorPersonaDia,
        presentacionCantidad: productos.presentacionCantidad,
        presentacionNombre: productos.presentacionNombre,
        excluyeVegetarianos: productos.excluyeVegetarianos
      }
    })
    .from(paseoItems)
    .innerJoin(productos, eq(productos.id, paseoItems.productoId))
    .where(and(eq(paseoItems.paseoId, paseoId), eq(productos.tipo, tipo)))
    .orderBy(asc(productos.categoria), asc(productos.nombre))

  if (!filas.length) return []

  // Un solo barrido por el historico: la captura mas reciente de cada
  // (producto, tienda). selectDistinctOn deja que lo resuelva Postgres.
  const vigentes = await db
    .selectDistinctOn([precios.productoId, precios.tiendaId], {
      productoId: precios.productoId,
      tiendaId: precios.tiendaId,
      valor: precios.valor,
      capturadoEn: precios.capturadoEn,
      origen: precios.origen
    })
    .from(precios)
    // Una captura ignorada no cuenta: el vigente es el mas reciente que sigue
    // en pie, no el mas reciente a secas.
    .where(eq(precios.ignorado, false))
    .orderBy(precios.productoId, precios.tiendaId, desc(precios.capturadoEn))

  const porProducto = new Map<number, typeof vigentes>()
  for (const p of vigentes) {
    const acc = porProducto.get(p.productoId) ?? []
    acc.push(p)
    porProducto.set(p.productoId, acc)
  }

  return filas.map((f) => ({
    id: f.id,
    cantidadOverride: f.cantidadOverride,
    tiendaElegidaId: f.tiendaElegidaId,
    comprado: f.comprado,
    producto: f.producto,
    precios: porProducto.get(f.producto.id) ?? []
  }))
}

export async function cargarVehiculos(paseoId: number): Promise<VehiculoCalculo[]> {
  const db = useDb()

  const lista = await db
    .select({
      id: vehiculos.id,
      descripcion: vehiculos.descripcion,
      gastoTotal: vehiculos.gastoTotal
    })
    .from(vehiculos)
    .where(eq(vehiculos.paseoId, paseoId))
    .orderBy(asc(vehiculos.id))

  if (!lista.length) return []

  const asientos = await db
    .select({ vehiculoId: vehiculoPasajeros.vehiculoId, huespedId: vehiculoPasajeros.huespedId })
    .from(vehiculoPasajeros)
    .innerJoin(vehiculos, eq(vehiculos.id, vehiculoPasajeros.vehiculoId))
    .where(eq(vehiculos.paseoId, paseoId))

  return lista.map((v) => ({
    ...v,
    pasajerosIds: asientos.filter((a) => a.vehiculoId === v.id).map((a) => a.huespedId)
  }))
}

/** Cuánto lleva abonado cada huésped del paseo, por id */
export async function cargarAbonos(paseoId: number): Promise<Record<number, number>> {
  const filas = await useDb()
    .select({
      huespedId: abonos.huespedId,
      total: sql<number>`coalesce(sum(${abonos.monto}), 0)::int`
    })
    .from(abonos)
    .innerJoin(huespedes, eq(huespedes.id, abonos.huespedId))
    .where(eq(huespedes.paseoId, paseoId))
    .groupBy(abonos.huespedId)

  return Object.fromEntries(filas.map((f) => [f.huespedId, f.total]))
}

/** Lista de compra ya calculada y costeada: lo que consumen mercado y licor */
export async function armarLista(paseoId: number, tipo: 'mercado' | 'licor') {
  const [paseo, gente, items, listaTiendas] = await Promise.all([
    cargarPaseo(paseoId),
    cargarGente(paseoId),
    cargarItems(paseoId, tipo),
    cargarTiendas()
  ])

  const tiendaIds = listaTiendas.map((t) => t.id)
  const costeados = items.map((item) =>
    costearItem(calcularItem(item, gente, paseo.diasConsumo), item, tiendaIds)
  )

  const resumen = resumirLista(costeados, tiendaIds)
  const presupuesto = tipo === 'licor' ? paseo.presupuestoLicor : paseo.presupuestoMercado

  return {
    tiendas: listaTiendas,
    diasConsumo: paseo.diasConsumo,
    ...resumen,
    presupuesto: evaluarPresupuesto(presupuesto, resumen.totalComprado, resumen.totalEfectivo)
  }
}
