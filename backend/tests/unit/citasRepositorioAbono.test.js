import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { ReservaRepositorio } from '../../src/repositorios/citasRepositorio.js';
import { ReservaServicio } from '../../src/servicios/reservaServicio.js';
import { pool } from '../../src/configuracion/baseDatos.js';
import { notificacionServicio } from '../../src/servicios/notificacionServicio.js';
import { googleCalendarServicio } from '../../src/servicios/googleCalendarServicio.js';
import { premioPuntosServicio } from '../../src/servicios/premioPuntosServicio.js';

const CITA = {
  marcaId: 1,
  clienteId: 2,
  servicioId: 3,
  codigoConfirmacion: 'ABC123',
  fecha: '2030-06-15',
  horaInicio: '10:00',
  horaFin: '11:00',
  estado: 'confirmada',
};

/** Simula la tabla citas con o sin las columnas de la migracion 029. */
function tablaCitas(columnasIniciales = ['id', 'notas_internas']) {
  const columnas = new Set(columnasIniciales);
  const sentencias = [];
  return {
    columnas,
    sentencias,
    async query(sql) {
      sentencias.push(sql);
      if (sql.startsWith('SHOW COLUMNS')) {
        return [[...columnas].map((Field) => ({ Field }))];
      }
      for (const [, nombre] of sql.matchAll(/ADD COLUMN (\w+)/g)) columnas.add(nombre);
      return [{}];
    },
    async execute(sql, valores) {
      sentencias.push(sql);
      if (sql.includes('comprobante_abono_ruta') && !columnas.has('comprobante_abono_ruta')) {
        throw Object.assign(new Error("Unknown column 'comprobante_abono_ruta'"), { code: 'ER_BAD_FIELD_ERROR' });
      }
      assert.equal((sql.match(/\?/g) ?? []).length, valores.length);
      return [{ insertId: 77 }];
    },
  };
}

describe('ReservaRepositorio y columnas de abono', () => {
  it('guarda una cita sin abono aunque falte la migracion 029', async () => {
    const tabla = tablaCitas();
    const id = await new ReservaRepositorio(tabla).crear(tabla, {
      ...CITA,
      comprobanteAbonoRuta: null,
      abonoMonto: null,
    });
    assert.equal(id, 77);
  });

  it('agrega las columnas faltantes y guarda el abono', async () => {
    const tabla = tablaCitas();
    const repo = new ReservaRepositorio(tabla);
    await repo.asegurarColumnasAbono();
    assert.ok(tabla.columnas.has('comprobante_abono_ruta'));
    assert.ok(tabla.columnas.has('abono_monto'));
    const id = await repo.crear(tabla, {
      ...CITA,
      comprobanteAbonoRuta: '/subidas/comprobantes/pago-1-1700000000000.jpg',
      abonoMonto: 10000,
    });
    assert.equal(id, 77);
  });

  it('no altera la tabla si las columnas ya existen', async () => {
    const tabla = tablaCitas(['id', 'comprobante_abono_ruta', 'abono_monto']);
    await new ReservaRepositorio(tabla).asegurarColumnasAbono();
    assert.deepEqual(tabla.sentencias, ['SHOW COLUMNS FROM citas']);
  });

  it('agrega solo la columna que falta', async () => {
    const tabla = tablaCitas(['id', 'comprobante_abono_ruta']);
    await new ReservaRepositorio(tabla).asegurarColumnasAbono();
    assert.equal(tabla.sentencias[1], 'ALTER TABLE citas ADD COLUMN abono_monto DECIMAL(12, 2) NULL');
  });
});

function servicioReserva({ requiereAbono, repo }) {
  const marca = {
    id: 1,
    slug: 'luna',
    nombre_comercial: 'Luna',
    activa: 1,
    plan_habilitado: 1,
    configuracion_json: { abono: { requiere_abono: requiereAbono, monto: 10000 } },
  };
  const servicio = new ReservaServicio({
    marcaRepo: { buscarPorIdCompleto: async () => marca, buscarPorId: async () => marca },
    servicioRepo: {
      buscarActivoPorId: async () => ({ id: 3, nombre: 'Manicure', duracion_minutos: 60, precio: 50000 }),
    },
    clienteRepo: { buscarPorTelefono: async () => null, crear: async () => 2 },
    reservaRepo: repo,
    estilistaRepo: { listarActivos: async () => [] },
    seleccionTelefonoRepo: { copiarACita: async () => { throw new Error('omitido en prueba'); } },
  });
  servicio.obtenerDisponibilidad = async () => ({ horarios: ['10:00'] });
  return servicio;
}

const ENTRADA = {
  marca_id: 1,
  servicio_id: 3,
  fecha: '2030-06-15',
  hora_inicio: '10:00',
  nombre: 'Cliente Test',
  telefono: '3001234567',
  correo: 'cliente@ejemplo.com',
  comprobante_abono_ruta: '/subidas/comprobantes/pago-1-1700000000000.jpg',
};

describe('ReservaServicio con la migracion 029 pendiente', () => {
  it('prepara las columnas antes de abrir la transaccion y completa la reserva', async (t) => {
    const tabla = tablaCitas();
    const repo = new ReservaRepositorio(tabla);
    repo.existeSolapamiento = async () => false;
    let confirmada = false;
    t.mock.method(console, 'error', () => {});
    t.mock.method(notificacionServicio, 'registrarNuevaCita', async () => {});
    t.mock.method(googleCalendarServicio, 'sincronizarCita', async () => {});
    t.mock.method(premioPuntosServicio, 'reservarSiAlcanza', async () => null);
    t.mock.method(pool, 'getConnection', async () => {
      assert.ok(tabla.columnas.has('comprobante_abono_ruta'));
      return {
        beginTransaction: async () => {},
        commit: async () => { confirmada = true; },
        rollback: async () => {},
        release: () => {},
        execute: async (sql, valores) => (sql.includes('agenda_candados')
          ? [[{ id: 1 }]]
          : tabla.execute(sql, valores)),
      };
    });

    const resultado = await servicioReserva({ requiereAbono: true, repo }).crearReservaPublica(ENTRADA);
    assert.equal(confirmada, true);
    assert.equal(resultado.confirmacion.cita.id, 77);
    assert.equal(resultado.confirmacion.cita.estado, 'pendiente');
  });

  it('responde 503 si no puede agregar las columnas de abono', async (t) => {
    t.mock.method(console, 'error', () => {});
    const repo = {
      asegurarColumnasAbono: async () => { throw new Error('ALTER command denied'); },
    };
    const resultado = await servicioReserva({ requiereAbono: true, repo }).crearReservaPublica(ENTRADA);
    assert.equal(resultado.codigoHttp, 503);
  });
});
