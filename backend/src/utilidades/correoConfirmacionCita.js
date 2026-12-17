import { escaparHtml } from './plantillaNotificacion.js';

function colorSeguro(valor, respaldo) {
  const texto = String(valor ?? '').trim();
  return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(texto) ? texto : respaldo;
}

function fechaLegible(fecha) {
  const texto = String(fecha ?? '').slice(0, 10);
  const [anio, mes, dia] = texto.split('-').map(Number);
  if (!anio || !mes || !dia) return texto;
  return new Date(Date.UTC(anio, mes - 1, dia)).toLocaleDateString('es-CO', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function armarCorreoConfirmacionCita({ confirmacion, urlConfirmar, urlDetalle }) {
  const cita = confirmacion?.cita ?? {};
  const marca = cita.marca ?? {};
  const nombreMarca = marca.nombreComercial || 'tu salon';
  const pendiente = cita.estado !== 'confirmada';
  const principal = colorSeguro(marca.colorPrincipal, '#5E6B4E');
  const fondo = colorSeguro(marca.colorFondo, '#F7F3EA');
  const texto = colorSeguro(marca.colorTexto, '#3A4232');
  const fecha = fechaLegible(cita.fecha);
  const hora = String(cita.horaInicio ?? '').slice(0, 5);
  const enlaceAccion = pendiente ? urlConfirmar : urlDetalle;
  const textoBoton = pendiente ? 'Confirmar asistencia' : 'Ver mi cita';
  const titulo = pendiente
    ? `Confirma tu cita en ${nombreMarca}`
    : `Tu cita en ${nombreMarca} ya esta en la agenda`;
  const intro = pendiente
    ? `Hola ${cita.cliente?.nombre || ''}, tu cita en ${nombreMarca} quedo reservada. Pulsa el boton: se abre tu cita y queda confirmada al instante.`
    : `Hola ${cita.cliente?.nombre || ''}, tu cita en ${nombreMarca} ya quedo confirmada.`;

  const asunto = pendiente
    ? `Confirma tu cita en ${nombreMarca}`
    : `Cita confirmada en ${nombreMarca}`;

  const cuerpoTexto = [
    intro,
    '',
    `Tienda: ${nombreMarca}`,
    `Servicio: ${cita.servicio?.nombre || ''}`,
    `Fecha: ${fecha}`,
    `Hora: ${hora}`,
    `Codigo: ${cita.codigo || ''}`,
    marca.direccion ? `Direccion: ${marca.direccion}` : '',
    '',
    `${textoBoton}: ${enlaceAccion}`,
    '',
    'Si no pediste esta cita, ignora este correo.',
  ].filter((linea) => linea !== '').join('\n');

  const html = `<!DOCTYPE html>
<html lang="es">
<body style="margin:0;padding:0;background:${fondo};font-family:Arial,Helvetica,sans-serif;color:${texto};">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:${fondo};padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background:#ffffff;border-radius:24px;overflow:hidden;">
          <tr>
            <td style="background:${principal};padding:28px 24px;text-align:center;">
              <p style="margin:0 0 8px;font-size:13px;letter-spacing:0.08em;text-transform:uppercase;color:#ffffff;">${escaparHtml(nombreMarca)}</p>
              <h1 style="margin:0;font-size:26px;line-height:1.25;color:#ffffff;">${escaparHtml(titulo)}</h1>
            </td>
          </tr>
          <tr>
            <td style="padding:28px 24px 8px;">
              <p style="margin:0 0 18px;font-size:16px;line-height:1.5;">${escaparHtml(intro)}</p>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:${fondo};border-radius:16px;">
                <tr>
                  <td style="padding:16px 18px;font-size:15px;line-height:1.7;">
                    <strong>Tienda:</strong> ${escaparHtml(nombreMarca)}<br>
                    <strong>Servicio:</strong> ${escaparHtml(cita.servicio?.nombre || '')}<br>
                    <strong>Fecha:</strong> ${escaparHtml(fecha)}<br>
                    <strong>Hora:</strong> ${escaparHtml(hora)}<br>
                    <strong>Codigo:</strong> ${escaparHtml(cita.codigo || '')}
                    ${marca.direccion ? `<br><strong>Direccion:</strong> ${escaparHtml(marca.direccion)}` : ''}
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:8px 24px 28px;">
              <a href="${escaparHtml(enlaceAccion)}" style="display:inline-block;min-height:48px;line-height:48px;padding:0 28px;border-radius:999px;background:${principal};color:#ffffff;text-decoration:none;font-weight:700;font-size:16px;">
                ${escaparHtml(textoBoton)}
              </a>
              <p style="margin:18px 0 0;font-size:13px;line-height:1.5;color:#6b7280;">
                Este aviso es de ${escaparHtml(nombreMarca)}. Si no pediste esta cita, ignora el correo.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return { asunto, texto: cuerpoTexto, html, pendiente };
}

export function armarCorreoCancelacionAbono({ confirmacion }) {
  const cita = confirmacion?.cita ?? {};
  const marca = cita.marca ?? {};
  const nombreMarca = marca.nombreComercial || 'tu salon';
  const principal = colorSeguro(marca.colorPrincipal, '#5E6B4E');
  const fondo = colorSeguro(marca.colorFondo, '#F7F3EA');
  const texto = colorSeguro(marca.colorTexto, '#3A4232');
  const fecha = fechaLegible(cita.fecha);
  const hora = String(cita.horaInicio ?? '').slice(0, 5);
  const nombreCliente = cita.cliente?.nombre || '';
  const titulo = `Cita cancelada en ${nombreMarca}`;
  const intro = `Hola ${nombreCliente}, tu cita en ${nombreMarca} fue cancelada porque no se valido el comprobante del abono.`;

  const asunto = `Cita cancelada en ${nombreMarca}`;

  const cuerpoTexto = [
    intro,
    '',
    `Tienda: ${nombreMarca}`,
    `Servicio: ${cita.servicio?.nombre || ''}`,
    `Fecha: ${fecha}`,
    `Hora: ${hora}`,
    cita.codigo ? `Codigo: ${cita.codigo}` : '',
    '',
    'Si crees que es un error, escribe a la tienda para agendar de nuevo.',
  ].filter((linea) => linea !== '').join('\n');

  const html = `<!DOCTYPE html>
<html lang="es">
<body style="margin:0;padding:0;background:${fondo};font-family:Arial,Helvetica,sans-serif;color:${texto};">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:${fondo};padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background:#ffffff;border-radius:24px;overflow:hidden;">
          <tr>
            <td style="background:${principal};padding:28px 24px;text-align:center;">
              <p style="margin:0 0 8px;font-size:13px;letter-spacing:0.08em;text-transform:uppercase;color:#ffffff;">${escaparHtml(nombreMarca)}</p>
              <h1 style="margin:0;font-size:26px;line-height:1.25;color:#ffffff;">${escaparHtml(titulo)}</h1>
            </td>
          </tr>
          <tr>
            <td style="padding:28px 24px 8px;">
              <p style="margin:0 0 18px;font-size:16px;line-height:1.5;">${escaparHtml(intro)}</p>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:${fondo};border-radius:16px;">
                <tr>
                  <td style="padding:16px 18px;font-size:15px;line-height:1.7;">
                    <strong>Tienda:</strong> ${escaparHtml(nombreMarca)}<br>
                    <strong>Servicio:</strong> ${escaparHtml(cita.servicio?.nombre || '')}<br>
                    <strong>Fecha:</strong> ${escaparHtml(fecha)}<br>
                    <strong>Hora:</strong> ${escaparHtml(hora)}
                    ${cita.codigo ? `<br><strong>Codigo:</strong> ${escaparHtml(cita.codigo)}` : ''}
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:8px 24px 28px;">
              <p style="margin:0;font-size:13px;line-height:1.5;color:#6b7280;">
                Si crees que es un error, escribe a ${escaparHtml(nombreMarca)} para agendar de nuevo.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return { asunto, texto: cuerpoTexto, html };
}
