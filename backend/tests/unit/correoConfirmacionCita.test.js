import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  armarCorreoConfirmacionCita,
  armarCorreoCancelacionAbono,
} from '../../src/utilidades/correoConfirmacionCita.js';

describe('armarCorreoConfirmacionCita', () => {
  const base = {
    cita: {
      estado: 'pendiente',
      codigo: 'ABC123',
      fecha: '2030-06-15',
      horaInicio: '10:00',
      servicio: { nombre: 'Manicure' },
      marca: {
        nombreComercial: 'Luna Nails',
        colorPrincipal: '#5E6B4E',
        direccion: 'Calle 10',
      },
      cliente: { nombre: 'Ana' },
    },
  };

  it('pone el nombre de la tienda y el boton para confirmar', () => {
    const armado = armarCorreoConfirmacionCita({
      confirmacion: base,
      urlConfirmar: 'https://ritualnails.store/m/luna/confirmar/ABC123',
      urlDetalle: 'https://ritualnails.store/m/luna/confirmacion/ABC123',
    });

    assert.equal(armado.pendiente, true);
    assert.match(armado.asunto, /Confirma tu cita en Luna Nails/);
    assert.match(armado.html, /Confirmar asistencia/);
    assert.match(armado.html, /https:\/\/ritualnails.store\/m\/luna\/confirmar\/ABC123/);
    assert.match(armado.texto, /Luna Nails/);
    assert.match(armado.html, /Calle 10/);
  });

  it('si la cita ya esta confirmada, el boton lleva al detalle', () => {
    const armado = armarCorreoConfirmacionCita({
      confirmacion: { cita: { ...base.cita, estado: 'confirmada' } },
      urlConfirmar: 'https://ritualnails.store/m/luna/confirmar/ABC123',
      urlDetalle: 'https://ritualnails.store/m/luna/confirmacion/ABC123',
    });

    assert.equal(armado.pendiente, false);
    assert.match(armado.html, /Ver mi cita/);
    assert.match(armado.html, /https:\/\/ritualnails.store\/m\/luna\/confirmacion\/ABC123/);
    assert.doesNotMatch(armado.html, /\/confirmar\//);
  });
});

describe('armarCorreoCancelacionAbono', () => {
  it('explica que se cancelo por abono no validado', () => {
    const armado = armarCorreoCancelacionAbono({
      confirmacion: {
        cita: {
          codigo: 'ABC123',
          fecha: '2030-06-15',
          horaInicio: '10:00',
          servicio: { nombre: 'Manicure' },
          marca: { nombreComercial: 'Luna Nails', colorPrincipal: '#5E6B4E' },
          cliente: { nombre: 'Ana', correo: 'ana@ejemplo.com' },
        },
      },
    });

    assert.match(armado.asunto, /Cita cancelada en Luna Nails/);
    assert.match(armado.texto, /no se valido el comprobante del abono/);
    assert.match(armado.html, /no se valido el comprobante del abono/);
    assert.match(armado.html, /Manicure/);
  });
});
