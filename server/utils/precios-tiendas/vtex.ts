import type { CandidatoPrecio, ProveedorPrecios, ResultadoProveedor } from './tipos'

/**
 * Proveedor para tiendas que corren sobre VTEX.
 *
 * VTEX expone la busqueda de catalogo con precios en la misma ruta para todas
 * sus tiendas, asi que un solo adaptador sirve para varias: cambia el host y
 * nada mas. Hoy lo usan Exito y D1.
 *
 * Sigue habiendo Cloudflare de por medio, asi que esto va a fallar de vez en
 * cuando: un fallo aqui nunca rompe la pantalla, solo deja el precio en manual.
 */

interface ProductoVtex {
  productName?: string
  linkText?: string
  items?: {
    sellers?: { commertialOffer?: { Price?: number; IsAvailable?: boolean } }[]
  }[]
}

export function proveedorVtex(opciones: {
  slug: string
  host: string
  nombre: string
  /** Como se arma el enlace al producto: VTEX usa /<linkText>/p */
  rutaProducto?: (linkText: string) => string
}): ProveedorPrecios {
  const { slug, host, nombre } = opciones
  const rutaProducto = opciones.rutaProducto ?? ((l: string) => `https://${host}/${l}/p`)

  return {
    slug,

    async buscar(termino, tiendaId, config): Promise<ResultadoProveedor> {
      const url =
        `https://${host}/api/catalog_system/pub/products/search` +
        `?ft=${encodeURIComponent(termino)}&_from=0&_to=${config.maximo - 1}`

      try {
        const crudo = await $fetch<ProductoVtex[]>(url, {
          timeout: config.timeoutMs,
          retry: 0,
          headers: {
            accept: 'application/json',
            'user-agent': config.userAgent,
            'accept-language': 'es-CO,es;q=0.9'
          }
        })

        if (!Array.isArray(crudo)) {
          return { estado: 'error', motivo: `${nombre} respondió algo que no es una lista` }
        }

        const candidatos: CandidatoPrecio[] = []
        for (const p of crudo) {
          const oferta = p.items?.[0]?.sellers?.[0]?.commertialOffer
          // Un producto agotado tiene precio 0 en VTEX: guardarlo seria mentir
          if (!oferta?.Price || oferta.Price <= 0 || oferta.IsAvailable === false) continue
          candidatos.push({
            tiendaId,
            nombre: p.productName ?? termino,
            valor: Math.round(oferta.Price),
            url: p.linkText ? rutaProducto(p.linkText) : null
          })
        }

        return { estado: 'ok', candidatos }
      } catch (e: any) {
        const codigo = e?.response?.status
        return {
          estado: 'error',
          motivo: codigo ? `${nombre} respondió ${codigo}` : `No se pudo llegar a ${nombre}`
        }
      }
    }
  }
}
