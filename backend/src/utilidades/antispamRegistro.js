export function revisarAntispamRegistro(datos = {}, opciones = {}) {
  const trampa = String(datos.empresa_web ?? datos.empresaWeb ?? '').trim();
  if (trampa) {
    return { error: 'No se pudo completar el registro.', codigoHttp: 422 };
  }

  const secreto = String(opciones.secretoCaptcha ?? '').trim();
  if (!secreto) return null;

  const token = String(datos.captcha_token ?? datos.captchaToken ?? '').trim();
  if (!token) {
    return {
      error: 'No se pudo comprobar que eres una persona. Intenta de nuevo.',
      codigoHttp: 422,
    };
  }

  return null;
}
