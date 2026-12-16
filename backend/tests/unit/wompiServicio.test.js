import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  WompiServicio,
  firmaEventoWompi,
  firmaIntegridadWompi,
} from '../../src/servicios/wompiServicio.js';

const SECRETO = 'test_events_secreto';

function credencialesListas() {
  return {
    publicKey: 'pub_test_abc',
    secretoIntegridad: 'test_integrity_abc',
    secretoEventos: SECRETO,
  };
}

function eventoDe(transaccion) {
  const evento = {
    timestamp: 1710000000,
    signature: {
      properties: ['transaction.id', 'transaction.status', 'transaction.amount_in_cents'],
    },
    data: { transaction: transaccion },
  };
  evento.signature.checksum = firmaEventoWompi(evento, SECRETO);
  return evento;
}

function servicioCon(deps = {}) {
  return new WompiServicio({
    entorno: { FRONTEND_URL: 'http://localhost:5173' },
    config: {
      obtener: async () => '',
      guardar: async () => {},
    },
    pagos: {
      crear: async () => {},
      buscarPorReferencia: async () => null,
      marcar: async () => true,
    },
    suscripcion: {
      validarTipoPlan: (tipo) => ({ tipo }),
      renovarPlan: async () => {},
    },
    ...deps,
  });
}

describe('WompiServicio', () => {
  it('arma la firma de integridad con referencia, monto y secreto', () => {
    const firma = firmaIntegridadWompi({
      referencia: 'marca-1-mensual-1',
      montoCentavos: 2500000,
      moneda: 'COP',
      secreto: 'test_integrity_abc',
    });
    assert.equal(firma.length, 64);
    assert.equal(
      firma,
      firmaIntegridadWompi({
        referencia: 'marca-1-mensual-1',
        montoCentavos: 2500000,
        moneda: 'COP',
        secreto: 'test_integrity_abc',
      })
    );
  });

  it('rechaza crear un pago si Wompi no esta configurado', async () => {
    const servicio = servicioCon();
    const resultado = await servicio.crearIntento(1, 'mensual');
    assert.equal(resultado.codigoHttp, 503);
    assert.match(resultado.error, /no esta configurado/);
  });

  it('rechaza un evento sin secreto de eventos', async () => {
    const servicio = servicioCon({
      leerCredenciales: undefined,
    });
    servicio.leerCredenciales = async () => ({
      publicKey: 'pub_test_abc',
      secretoIntegridad: 'test_integrity_abc',
      secretoEventos: '',
    });

    const resultado = await servicio.confirmarEvento(eventoDe({
      id: 'tx-1',
      reference: 'marca-1-mensual-1',
      status: 'APPROVED',
      amount_in_cents: 2500000,
    }));

    assert.equal(resultado.codigoHttp, 503);
  });

  it('rechaza una firma invalida', async () => {
    const servicio = servicioCon();
    servicio.leerCredenciales = async () => credencialesListas();
    const evento = eventoDe({
      id: 'tx-1',
      reference: 'marca-1-mensual-1',
      status: 'APPROVED',
      amount_in_cents: 2500000,
    });
    evento.signature.checksum = '0'.repeat(64);

    const resultado = await servicio.confirmarEvento(evento);
    assert.equal(resultado.codigoHttp, 401);
    assert.match(resultado.error, /invalida/);
  });

  it('marca rechazado un pago declinado y no renueva el plan', async () => {
    const marcados = [];
    let renovado = false;
    const servicio = servicioCon({
      pagos: {
        buscarPorReferencia: async () => ({
          estado: 'pendiente',
          monto_centavos: 2500000,
          plan_tipo: 'mensual',
          marca_id: 4,
        }),
        marcar: async (referencia, estado) => {
          marcados.push({ referencia, estado });
          return true;
        },
      },
      suscripcion: {
        renovarPlan: async () => {
          renovado = true;
        },
      },
    });
    servicio.leerCredenciales = async () => credencialesListas();

    const resultado = await servicio.confirmarEvento(eventoDe({
      id: 'tx-no',
      reference: 'marca-4-mensual-1',
      status: 'DECLINED',
      amount_in_cents: 2500000,
      currency: 'COP',
    }));

    assert.equal(resultado.pendiente, true);
    assert.equal(renovado, false);
    assert.deepEqual(marcados, [{ referencia: 'marca-4-mensual-1', estado: 'rechazado' }]);
  });

  it('no renueva si el monto no coincide con el plan', async () => {
    let renovado = false;
    const servicio = servicioCon({
      pagos: {
        buscarPorReferencia: async () => ({
          estado: 'pendiente',
          monto_centavos: 2500000,
          plan_tipo: 'mensual',
          marca_id: 4,
        }),
        marcar: async () => {
          throw new Error('No debe aprobar un monto distinto');
        },
      },
      suscripcion: {
        renovarPlan: async () => {
          renovado = true;
        },
      },
    });
    servicio.leerCredenciales = async () => credencialesListas();

    const resultado = await servicio.confirmarEvento(eventoDe({
      id: 'tx-monto',
      reference: 'marca-4-mensual-1',
      status: 'APPROVED',
      amount_in_cents: 100,
      currency: 'COP',
    }));

    assert.equal(resultado.codigoHttp, 409);
    assert.equal(renovado, false);
  });

  it('renueva el plan cuando el pago aprobado coincide', async () => {
    const renovaciones = [];
    const servicio = servicioCon({
      pagos: {
        buscarPorReferencia: async () => ({
          estado: 'pendiente',
          monto_centavos: 2500000,
          plan_tipo: 'mensual',
          marca_id: 4,
        }),
        marcar: async () => true,
      },
      suscripcion: {
        renovarPlan: async (marcaId, datos) => {
          renovaciones.push({ marcaId, datos });
        },
      },
    });
    servicio.leerCredenciales = async () => credencialesListas();

    const resultado = await servicio.confirmarEvento(eventoDe({
      id: 'tx-ok',
      reference: 'marca-4-mensual-1',
      status: 'APPROVED',
      amount_in_cents: 2500000,
      currency: 'COP',
    }));

    assert.equal(resultado.aprobado, true);
    assert.equal(resultado.marcaId, 4);
    assert.equal(renovaciones.length, 1);
    assert.equal(renovaciones[0].marcaId, 4);
    assert.equal(renovaciones[0].datos.plan_tipo, 'mensual');
  });
});
