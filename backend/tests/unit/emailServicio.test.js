import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { EmailServicio } from '../../src/servicios/emailServicio.js';

describe('EmailServicio', () => {
  let fetchOriginal;

  beforeEach(() => {
    fetchOriginal = globalThis.fetch;
  });

  afterEach(() => {
    globalThis.fetch = fetchOriginal;
  });

  it('no envia si no hay destinatario', async () => {
    const servicio = new EmailServicio();
    const resultado = await servicio.enviar({
      para: '',
      asunto: 'Hola',
      texto: 'Cuerpo',
      transporte: { sendMail: async () => ({}) },
    });
    assert.equal(resultado.omitido, true);
    assert.equal(resultado.motivo, 'sin_destinatario');
  });

  it('traduce un corte de red del SMTP', async () => {
    const servicio = new EmailServicio();
    const resultado = await servicio.enviar({
      para: 'ana@ejemplo.com',
      asunto: 'Hola',
      texto: 'Cuerpo',
      remitente: 'Marca <marca@ejemplo.com>',
      transporte: {
        sendMail: async () => {
          throw new Error('connect ETIMEDOUT 142.250.1.1:587');
        },
      },
    });

    assert.equal(resultado.error, true);
    assert.match(resultado.motivo, /tiempo agotado o bloqueado/);
  });

  it('traduce un rechazo de usuario o contrasena de Gmail', async () => {
    const servicio = new EmailServicio();
    const resultado = await servicio.enviar({
      para: 'ana@ejemplo.com',
      asunto: 'Hola',
      texto: 'Cuerpo',
      transporte: {
        sendMail: async () => {
          throw new Error('Invalid login: 535-5.7.8');
        },
      },
    });

    assert.equal(resultado.error, true);
    assert.match(resultado.motivo, /contraseña de aplicación/);
  });

  it('no confirma una cita con el correo de la plataforma', async () => {
    const servicio = new EmailServicio();
    const resultado = await servicio.enviarConfirmacionReserva();
    assert.equal(resultado.omitido, true);
    assert.equal(resultado.motivo, 'confirmacion_requiere_smtp_marca');
  });

  it('omite la confirmacion si la clienta no dejo correo', async () => {
    const servicio = new EmailServicio();
    const resultado = await servicio.enviarConfirmacionReservaMarca({
      confirmacion: { cita: { cliente: {} } },
      smtp: { host: 'smtp.gmail.com', usuario: 'a@b.com', contrasena: 'x' },
    });
    assert.equal(resultado.omitido, true);
    assert.equal(resultado.motivo, 'cliente_sin_correo');
  });

  it('omite la confirmacion si la marca no configuro SMTP', async () => {
    const servicio = new EmailServicio();
    const resultado = await servicio.enviarConfirmacionReservaMarca({
      confirmacion: { cita: { cliente: { correo: 'ana@ejemplo.com' } } },
      smtp: null,
    });
    assert.equal(resultado.omitido, true);
    assert.equal(resultado.motivo, 'smtp_no_configurado');
  });

  it('explica cuando Resend esta en modo prueba', async () => {
    globalThis.fetch = async () => ({
      ok: false,
      status: 403,
      json: async () => ({ message: 'You can only send testing emails to your own email address' }),
    });

    const servicio = new EmailServicio();
    const resultado = await servicio.enviarPlataforma({
      para: 'ana@ejemplo.com',
      asunto: 'Recupera tu acceso',
      texto: 'Enlace',
      credenciales: { resendApiKey: 're_test' },
    });

    assert.equal(resultado.error, true);
    assert.match(resultado.motivo, /modo prueba/);
  });

  it('devuelve el error de Resend si la API falla', async () => {
    globalThis.fetch = async () => ({
      ok: false,
      status: 422,
      json: async () => ({ message: 'Invalid `to` field' }),
    });

    const servicio = new EmailServicio();
    const resultado = await servicio.enviarPlataforma({
      para: 'ana@ejemplo.com',
      asunto: 'Hola',
      texto: 'Cuerpo',
      credenciales: { resendApiKey: 're_test', remitente: 'Agenda <hola@marca.com>' },
    });

    assert.equal(resultado.error, true);
    assert.equal(resultado.motivo, 'Invalid `to` field');
  });

  it('no se cae si Resend no responde', async () => {
    globalThis.fetch = async () => {
      throw new Error('network down');
    };

    const servicio = new EmailServicio();
    const resultado = await servicio.enviarPlataforma({
      para: 'ana@ejemplo.com',
      asunto: 'Hola',
      texto: 'Cuerpo',
      credenciales: { resendApiKey: 're_test' },
    });

    assert.equal(resultado.error, true);
    assert.equal(resultado.motivo, 'network down');
  });
});
