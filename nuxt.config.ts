import tailwindcss from '@tailwindcss/vite'

export default defineNuxtConfig({
  compatibilityDate: '2026-08-19',
  devtools: { enabled: true },

  modules: ['@nuxtjs/color-mode', 'nuxt-auth-utils', '@nuxt/fonts'],

  css: ['~/assets/css/main.css'],

  fonts: {
    families: [
      // El eje wonk de Fraunces es el unico gesto no funcional de la marca:
      // a tamano de titular se lee tipografiado por alguien, no generado.
      { name: 'Fraunces', provider: 'google', weights: [400, 600] },
      // Archivo en vez de Instrument Sans: mas estructura y mas caracter en
      // tamanos de tabla, y no es la grotesca por defecto de nadie.
      { name: 'Archivo', provider: 'google', weights: [400, 500, 600, 700] }
    ]
  },

  app: {
    head: {
      htmlAttrs: { lang: 'es-CO' },
      title: 'Gestor de Fincas',
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'description', content: 'Organiza paseos de finca: fincas, huespedes, mercado, licor y cuentas' },
        { name: 'color-scheme', content: 'light dark' },
        { name: 'theme-color', content: '#eff4e1', media: '(prefers-color-scheme: light)' },
        { name: 'theme-color', content: '#16241c', media: '(prefers-color-scheme: dark)' }
      ],
      link: [
        // El SVG manda donde se soporta y trae su propio prefers-color-scheme.
        // El .ico cubre navegadores viejos y lleva dentro 16, 32 y 48 px
        // dibujados a mano, no escalados: a 16 px el antialiasing de un vector
        // reparte las lineas de 1 px entre dos filas y queda turbio.
        { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
        { rel: 'icon', type: 'image/x-icon', href: '/favicon.ico', sizes: '48x48' },
        { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' }
      ]
    }
  },

  vite: {
    plugins: [tailwindcss()]
  },

  colorMode: {
    classSuffix: '',
    preference: 'system',
    fallback: 'light',
    storageKey: 'fincas-color-mode'
  },

  runtimeConfig: {
    // DATABASE_URL se comparte con drizzle-kit, por eso no lleva el prefijo NUXT_
    databaseUrl: process.env.DATABASE_URL || '',
    // Techo de espera por tienda al buscar precios. Si una no responde a tiempo,
    // el precio se captura a mano y la pantalla no se bloquea.
    scrapingTimeoutMs: '8000',
    scrapingUserAgent: '',
    // Base publica para los enlaces de los correos. En desarrollo apunta al
    // dev server; en produccion es obligatoria, porque un enlace a localhost
    // en la bandeja de alguien no lleva a ninguna parte.
    urlPublica: 'http://localhost:3000',
    smtpHost: 'localhost',
    smtpPort: '1026',
    smtpUser: '',
    smtpPassword: '',
    smtpFrom: 'Gestor de Fincas <no-reply@gestor-fincas.local>',
    // Si esta definida, el correo sale por la API HTTP de Brevo en lugar de
    // SMTP. Hace falta en Render: el plan gratuito bloquea los puertos SMTP.
    brevoApiKey: '',
    // Secreto que exige el disparo externo de la limpieza de la papelera
    cronSecret: ''
  }
})
