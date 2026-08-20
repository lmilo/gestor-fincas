import nodemailer, { type Transporter } from 'nodemailer'

/**
 * Envio de correo con dos vias, porque una sola no basta.
 *
 * SMTP es el camino natural y el que usa Mailpit en desarrollo. En produccion
 * resulta no serlo: Render bloquea los puertos SMTP salientes en el plan
 * gratuito y la conexion muere con ETIMEDOUT sin llegar a abrirse. Por eso
 * existe la via HTTP: la API de Brevo va por el 443, que ningun proveedor
 * bloquea.
 *
 * Se elige sola. Si hay clave de API, se usa HTTP; si no, SMTP.
 */

export interface Correo {
  para: string
  asunto: string
  html: string
  texto: string
}

/** Sin esto nodemailer espera dos minutos antes de rendirse con un puerto bloqueado */
const TIEMPOS = {
  connectionTimeout: 10_000,
  greetingTimeout: 10_000,
  socketTimeout: 20_000
}

let transporte: Transporter | null = null

function obtenerTransporte(): Transporter {
  if (transporte) return transporte
  const config = useRuntimeConfig()
  const conCredenciales = Boolean(config.smtpUser && config.smtpPassword)

  transporte = nodemailer.createTransport({
    host: config.smtpHost,
    port: Number(config.smtpPort),
    // 465 es TLS implicito; 587, 2525 y 1025 negocian con STARTTLS
    secure: Number(config.smtpPort) === 465,
    ...TIEMPOS,
    ...(conCredenciales
      ? { auth: { user: config.smtpUser, pass: config.smtpPassword }, requireTLS: true }
      : { ignoreTLS: true })
  })
  return transporte
}

async function enviarPorBrevo(correo: Correo, clave: string) {
  const config = useRuntimeConfig()
  // "Gestor de Fincas <avisos@ejemplo.com>" -> nombre y direccion por separado
  const from = String(config.smtpFrom || '')
  const m = from.match(/^\s*(.*?)\s*<([^>]+)>\s*$/)
  const remitente = m ? { name: m[1], email: m[2] } : { email: from }

  await $fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': clave, 'content-type': 'application/json' },
    body: {
      sender: remitente,
      to: [{ email: correo.para }],
      subject: correo.asunto,
      htmlContent: correo.html,
      textContent: correo.texto
    }
  })
}

/**
 * Manda el correo y devuelve si salio.
 *
 * No lanza: un fallo de correo no puede tumbar el registro de un usuario que ya
 * quedo creado en la base. Quien llama decide que decirle a la persona, y
 * siempre hay un boton de reenviar.
 */
export async function enviarCorreo(correo: Correo): Promise<boolean> {
  const config = useRuntimeConfig()
  try {
    if (config.brevoApiKey) {
      await enviarPorBrevo(correo, config.brevoApiKey)
    } else {
      await obtenerTransporte().sendMail({
        from: config.smtpFrom,
        to: correo.para,
        subject: correo.asunto,
        text: correo.texto,
        html: correo.html
      })
    }
    return true
  } catch (e) {
    console.error('[correo] no se pudo enviar a', correo.para, e)
    return false
  }
}
