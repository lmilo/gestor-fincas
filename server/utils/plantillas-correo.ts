/**
 * Plantillas de correo.
 *
 * Estilos en linea y tablas, no clases ni flexbox: los clientes de correo
 * ignoran el CSS de <head> y Outlook no entiende flex. Es HTML de 2005 a
 * proposito. Los colores son los tokens de la marca escritos en hex porque
 * ningun cliente de correo resuelve OKLCH ni variables CSS.
 *
 * Cada correo lleva su version en texto plano: sin ella los filtros de spam
 * castigan el mensaje, y hay gente que lee en texto.
 */

const PAPEL = '#eff4e1'
const TINTA = '#20301f'
const TINTA_SUAVE = '#5c6b53'
const VERDE = '#1a472f'
const LINEA = '#d7ddc4'

function envoltura(titulo: string, cuerpo: string, boton?: { texto: string; url: string }) {
  return `<!doctype html>
<html lang="es"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${titulo}</title></head>
<body style="margin:0;padding:0;background:${PAPEL}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${PAPEL};padding:32px 16px">
<tr><td align="center">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#fbfdf4;border:1px solid ${LINEA};border-radius:6px">
    <tr><td style="padding:28px 32px 0">
      <p style="margin:0;font:600 15px/1.4 Georgia,serif;color:${VERDE};letter-spacing:-.01em">Gestor de Fincas</p>
    </td></tr>
    <tr><td style="padding:20px 32px 0">
      <h1 style="margin:0 0 12px;font:400 24px/1.25 Georgia,serif;color:${TINTA}">${titulo}</h1>
      ${cuerpo}
    </td></tr>
    ${
      boton
        ? `<tr><td style="padding:24px 32px 0">
      <a href="${boton.url}" style="display:inline-block;background:${VERDE};color:${PAPEL};text-decoration:none;padding:12px 22px;border-radius:5px;font:500 14px/1 -apple-system,system-ui,sans-serif">${boton.texto}</a>
    </td></tr>
    <tr><td style="padding:16px 32px 0">
      <p style="margin:0;font:400 12px/1.5 -apple-system,system-ui,sans-serif;color:${TINTA_SUAVE}">Si el botón no funciona, copia este enlace:<br>
      <span style="word-break:break-all;color:${VERDE}">${boton.url}</span></p>
    </td></tr>`
        : ''
    }
    <tr><td style="padding:28px 32px 28px">
      <p style="margin:0;padding-top:16px;border-top:1px solid ${LINEA};font:400 11px/1.5 -apple-system,system-ui,sans-serif;color:${TINTA_SUAVE}">
        Este correo salió de Gestor de Fincas. Si no esperabas nada de aquí, puedes ignorarlo.
      </p>
    </td></tr>
  </table>
</td></tr></table>
</body></html>`
}

const p = (texto: string) =>
  `<p style="margin:0 0 12px;font:400 15px/1.6 -apple-system,system-ui,sans-serif;color:${TINTA}">${texto}</p>`

export function correoVerificacion(nombre: string, url: string) {
  return {
    asunto: 'Confirma tu correo · Gestor de Fincas',
    html: envoltura(
      'Confirma tu correo',
      p(`Hola ${nombre}, ya casi. Confirma este correo y entras.`) +
        p('El enlace sirve por 24 horas.'),
      { texto: 'Confirmar mi correo', url }
    ),
    texto: `Hola ${nombre}.\n\nConfirma tu correo para entrar a Gestor de Fincas:\n${url}\n\nEl enlace sirve por 24 horas.`
  }
}

export function correoReseteo(nombre: string, url: string) {
  return {
    asunto: 'Cambiar tu contraseña · Gestor de Fincas',
    html: envoltura(
      'Cambiar tu contraseña',
      p(`Hola ${nombre}, alguien pidió cambiar la contraseña de esta cuenta.`) +
        p('Si fuiste tú, entra al enlace. El enlace sirve por una hora.') +
        p('Si no fuiste tú, ignora este correo: tu contraseña sigue igual.'),
      { texto: 'Poner una contraseña nueva', url }
    ),
    texto: `Hola ${nombre}.\n\nAlguien pidió cambiar la contraseña de esta cuenta:\n${url}\n\nEl enlace sirve por una hora. Si no fuiste tú, ignora este correo.`
  }
}

export function correoInvitacion(opciones: {
  invitadoPor: string
  paseo: string
  fechas: string
  url: string
}) {
  const { invitadoPor, paseo, fechas, url } = opciones
  return {
    asunto: `${invitadoPor} te invitó a organizar «${paseo}»`,
    html: envoltura(
      'Te invitaron a organizar un paseo',
      p(`<strong>${invitadoPor}</strong> te invitó a colaborar en la organización de <strong>${paseo}</strong>, ${fechas}.`) +
        p('Vas a poder anotar fincas, confirmar gente, armar el mercado y llevar las cuentas.') +
        p('La invitación sirve por 7 días.'),
      { texto: 'Ver la invitación', url }
    ),
    texto: `${invitadoPor} te invitó a colaborar en la organización de "${paseo}", ${fechas}.\n\n${url}\n\nLa invitación sirve por 7 días.`
  }
}
