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

  it('omite la confirmacion de plataforma si la clienta no dejo correo', async () => {
    const servicio = new EmailServicio();
    const resultado = await servicio.enviarConfirmacionReserva({
      confirmacion: { cita: { cliente: {} } },
    });
    assert.equal(resultado.omitido, true);
    assert.equal(resultado.motivo, 'cliente_sin_correo');
  });

  it('arma un correo de plataforma con el boton de confirmar', async () => {
    globalThis.fetch = async (_url, opciones) => {
      const cuerpo = JSON.parse(opciones.body);
      assert.match(cuerpo.subject, /Confirma tu cita en Luna Nails/);
      assert.match(cuerpo.html, /Confirmar asistencia/);
      assert.match(cuerpo.html, /https:\/\/ritualnails.store\/m\/luna\/confirmar\/ABC123/);
      assert.match(cuerpo.text, /Luna Nails/);
      return { ok: true, json: async () => ({ id: 're_1' }) };
    };

    const servicio = new EmailServicio();
    servicio.resolverCredencialesPlataforma = async () => ({ resendApiKey: 're_test' });
    const resultado = await servicio.enviarConfirmacionReservaPlataforma({
      confirmacion: {
        cita: {
          estado: 'pendiente',
          codigo: 'ABC123',
          fecha: '2030-06-15',
          horaInicio: '10:00',
          servicio: { nombre: 'Manicure' },
          marca: { nombreComercial: 'Luna Nails' },
          cliente: { nombre: 'Ana', correo: 'ana@ejemplo.com' },
        },
      },
      urlConfirmar: 'https://ritualnails.store/m/luna/confirmar/ABC123',
      urlDetalle: 'https://ritualnails.store/m/luna/confirmacion/ABC123',
    });

    assert.equal(resultado.enviado, true);
    assert.equal(resultado.proveedor, 'resend');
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
