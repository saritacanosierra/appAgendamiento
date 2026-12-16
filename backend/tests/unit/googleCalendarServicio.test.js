import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { GoogleCalendarServicio } from '../../src/servicios/googleCalendarServicio.js';

const CLAVES = ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'GOOGLE_REDIRECT_URI', 'FRONTEND_URL'];

function guardarEntorno() {
  return Object.fromEntries(CLAVES.map((clave) => [clave, process.env[clave]]));
}

function restaurarEntorno(previo) {
  for (const clave of CLAVES) {
    if (previo[clave] === undefined) delete process.env[clave];
    else process.env[clave] = previo[clave];
  }
}

function dejarGoogleListo() {
  process.env.GOOGLE_CLIENT_ID = 'cliente-prueba';
  process.env.GOOGLE_CLIENT_SECRET = 'secreto-prueba';
  process.env.GOOGLE_REDIRECT_URI = 'http://localhost:3000/api/google/callback';
  process.env.FRONTEND_URL = 'http://localhost:5173';
}

describe('GoogleCalendarServicio', () => {
  let entornoPrevio;
  let fetchOriginal;

  beforeEach(() => {
    entornoPrevio = guardarEntorno();
    fetchOriginal = globalThis.fetch;
    for (const clave of CLAVES) delete process.env[clave];
  });

  afterEach(() => {
    restaurarEntorno(entornoPrevio);
    globalThis.fetch = fetchOriginal;
  });

  it('informa que Google no esta activo si faltan las credenciales', async () => {
    const servicio = new GoogleCalendarServicio({
      obtenerConfiguracionJson: async () => ({}),
    });

    const estado = await servicio.obtenerEstado(4);
    assert.equal(estado.disponible, false);
    assert.equal(estado.conectado, false);
    assert.match(estado.mensajePlataforma, /no esta activa/);
  });

  it('no arma la url de autorizacion si Google no esta configurado', async () => {
    const servicio = new GoogleCalendarServicio({
      obtenerConfiguracionJson: async () => ({}),
    });

    const resultado = await servicio.generarUrlAutorizacion(4);
    assert.equal(resultado.codigoHttp, 503);
  });

  it('arma la url de Google con el reto PKCE', async () => {
    dejarGoogleListo();
    const servicio = new GoogleCalendarServicio({
      obtenerConfiguracionJson: async () => ({}),
    });

    const resultado = await servicio.generarUrlAutorizacion(4);
    const url = new URL(resultado.url);
    assert.equal(url.origin, 'https://accounts.google.com');
    assert.equal(url.searchParams.get('client_id'), 'cliente-prueba');
    assert.equal(url.searchParams.get('code_challenge_method'), 'S256');
    assert.ok(url.searchParams.get('state'));
    assert.ok(url.searchParams.get('code_challenge'));
  });

  it('rechaza un callback sin codigo o sin estado', async () => {
    const servicio = new GoogleCalendarServicio({
      obtenerConfiguracionJson: async () => ({}),
    });

    const resultado = await servicio.procesarCallback('', 'estado');
    assert.equal(resultado.codigoHttp, 400);
    assert.match(resultado.error, /callback invalidos/);
  });

  it('rechaza un estado OAuth que no se pidio', async () => {
    const servicio = new GoogleCalendarServicio({
      obtenerConfiguracionJson: async () => ({}),
    });

    const resultado = await servicio.procesarCallback('codigo', 'estado-ajeno');
    assert.equal(resultado.codigoHttp, 400);
    assert.match(resultado.error, /expirado/);
  });

  it('devuelve el error de Google si no entrega el token', async () => {
    dejarGoogleListo();
    globalThis.fetch = async () => ({
      ok: false,
      json: async () => ({ error_description: 'Invalid authorization code' }),
    });

    const servicio = new GoogleCalendarServicio({
      obtenerConfiguracionJson: async () => ({}),
      actualizarConfiguracionJson: async () => {
        throw new Error('No debe guardar');
      },
    });

    const autorizacion = await servicio.generarUrlAutorizacion(4);
    const state = new URL(autorizacion.url).searchParams.get('state');
    const resultado = await servicio.procesarCallback('codigo-malo', state);

    assert.equal(resultado.codigoHttp, 502);
    assert.equal(resultado.error, 'Invalid authorization code');
  });

  it('guarda el refresh token y vuelve al panel', async () => {
    dejarGoogleListo();
    let guardado;
    globalThis.fetch = async () => ({
      ok: true,
      json: async () => ({ refresh_token: 'refresh-nuevo', access_token: 'acceso' }),
    });

    const servicio = new GoogleCalendarServicio({
      obtenerConfiguracionJson: async () => ({}),
      actualizarConfiguracionJson: async (marcaId, json) => {
        assert.equal(marcaId, 4);
        guardado = json;
      },
    });

    const autorizacion = await servicio.generarUrlAutorizacion(4);
    const state = new URL(autorizacion.url).searchParams.get('state');
    const resultado = await servicio.procesarCallback('codigo-ok', state);

    assert.equal(
      resultado.redirectUrl,
      'http://localhost:5173/admin/configuracion-marca?google=conectado'
    );
    assert.equal(guardado.google_calendar.refresh_token, 'refresh-nuevo');
    assert.equal(guardado.google_calendar.calendario_id, 'primary');
  });

  it('desconecta la marca si Google revoco el acceso', async () => {
    dejarGoogleListo();
    let desconectado = false;
    globalThis.fetch = async () => ({
      ok: false,
      json: async () => ({ error: 'invalid_grant' }),
    });

    const servicio = new GoogleCalendarServicio({
      obtenerConfiguracionJson: async () => ({
        google_calendar: { refresh_token: 'viejo', calendario_id: 'primary' },
      }),
      actualizarConfiguracionJson: async (_marcaId, json) => {
        assert.equal(json.google_calendar, null);
        desconectado = true;
      },
    });

    const token = await servicio.obtenerAccessToken(4);
    assert.equal(token, null);
    assert.equal(desconectado, true);
  });

  it('omite la cita si la marca no conecto el calendario', async () => {
    const servicio = new GoogleCalendarServicio({
      obtenerConfiguracionJson: async () => ({}),
    });

    const resultado = await servicio.sincronizarCita(4, {
      fecha: '2030-06-17',
      horaInicio: '10:00',
      horaFin: '11:00',
    });

    assert.equal(resultado.omitido, true);
    assert.equal(resultado.motivo, 'sin_conexion');
  });

  it('devuelve el error de Calendar si no puede crear el evento', async () => {
    dejarGoogleListo();
    globalThis.fetch = async (url) => {
      if (String(url).includes('oauth2.googleapis.com')) {
        return { ok: true, json: async () => ({ access_token: 'acceso' }) };
      }
      return {
        ok: false,
        status: 403,
        json: async () => ({ error: { message: 'Insufficient permissions' } }),
      };
    };

    const servicio = new GoogleCalendarServicio({
      obtenerConfiguracionJson: async () => ({
        google_calendar: { refresh_token: 'refresh', calendario_id: 'primary' },
        zona_horaria: 'America/Bogota',
      }),
    });

    const resultado = await servicio.sincronizarCita(4, {
      fecha: '2030-06-17',
      horaInicio: '10:00',
      horaFin: '11:00',
      clienteNombre: 'Ana',
    });

    assert.equal(resultado.codigoHttp, 403);
    assert.equal(resultado.error, 'Insufficient permissions');
  });
});
