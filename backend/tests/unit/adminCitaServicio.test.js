import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { AdminCitaServicio, AdminClienteServicio } from '../../src/servicios/adminCitaServicio.js';

function reposQueNoTocanBd() {
  return {
    citaRepo: {
      buscarPorId: async () => {
        throw new Error('No debe leer la cita');
      },
    },
    clienteRepo: {
      buscarPorTelefono: async () => {
        throw new Error('No debe buscar cliente');
      },
      buscarPorId: async () => {
        throw new Error('No debe buscar cliente');
      },
    },
    servicioRepo: {
      buscarActivoPorId: async () => {
        throw new Error('No debe buscar servicio');
      },
    },
    marcaRepo: {
      buscarPorIdCompleto: async () => {
        throw new Error('No debe leer la marca');
      },
    },
    estilistaRepo: {
      listarActivos: async () => {
        throw new Error('No debe listar estilistas');
      },
    },
    reservaServicio: {
      obtenerDisponibilidad: async () => {
        throw new Error('No debe consultar horarios');
      },
    },
  };
}

describe('AdminCitaServicio', () => {
  it('rechaza una cita del panel sin datos', async () => {
    const servicio = new AdminCitaServicio(reposQueNoTocanBd());
    const resultado = await servicio.crearCitaAdmin(1, {});

    assert.equal(resultado.codigoHttp, 422);
    assert.equal(resultado.error, 'Datos invalidos.');
    assert.ok(resultado.errores.servicio_id);
    assert.ok(resultado.errores.fecha);
  });

  it('rechaza un estado que no existe', async () => {
    const servicio = new AdminCitaServicio({
      ...reposQueNoTocanBd(),
      servicioRepo: {
        buscarActivoPorId: async () => {
          throw new Error('No debe buscar servicio');
        },
      },
    });

    const resultado = await servicio.crearCitaAdmin(1, {
      servicio_id: 2,
      fecha: '2030-06-17',
      hora_inicio: '10:00',
      estado: 'inventado',
    });

    assert.equal(resultado.codigoHttp, 422);
    assert.equal(resultado.errores.estado, 'Estado invalido.');
  });

  it('responde 404 si el servicio no es de la marca', async () => {
    const servicio = new AdminCitaServicio({
      ...reposQueNoTocanBd(),
      servicioRepo: {
        buscarActivoPorId: async (marcaId, servicioId) => {
          assert.equal(marcaId, 7);
          assert.equal(servicioId, 2);
          return null;
        },
      },
    });

    const resultado = await servicio.crearCitaAdmin(7, {
      servicio_id: 2,
      cliente_id: 3,
      fecha: '2030-06-17',
      hora_inicio: '10:00',
    });

    assert.equal(resultado.codigoHttp, 404);
    assert.equal(resultado.error, 'Servicio no encontrado.');
  });

  it('responde 404 si el cliente no es de la marca', async () => {
    const servicio = new AdminCitaServicio({
      ...reposQueNoTocanBd(),
      servicioRepo: {
        buscarActivoPorId: async () => ({ id: 2, duracion_minutos: 60 }),
      },
      clienteRepo: {
        buscarPorId: async (marcaId, clienteId) => {
          assert.equal(marcaId, 7);
          assert.equal(clienteId, 9);
          return null;
        },
      },
    });

    const resultado = await servicio.crearCitaAdmin(7, {
      servicio_id: 2,
      cliente_id: 9,
      fecha: '2030-06-17',
      hora_inicio: '10:00',
    });

    assert.equal(resultado.codigoHttp, 404);
    assert.equal(resultado.error, 'Cliente no encontrado.');
  });

  it('rechaza una hora fuera del dia de la marca', async () => {
    const servicio = new AdminCitaServicio({
      ...reposQueNoTocanBd(),
      servicioRepo: {
        buscarActivoPorId: async () => ({ id: 2, duracion_minutos: 60 }),
      },
      clienteRepo: {
        buscarPorId: async () => ({ id: 3, nombre: 'Ana', correo: 'ana@ejemplo.com' }),
      },
      marcaRepo: {
        buscarPorIdCompleto: async () => ({ horarios_json: {} }),
      },
      estilistaRepo: {
        listarActivos: async () => [],
      },
    });

    const resultado = await servicio.crearCitaAdmin(7, {
      servicio_id: 2,
      cliente_id: 3,
      fecha: '2030-06-17',
      hora_inicio: '10:00',
    });

    assert.equal(resultado.codigoHttp, 409);
    assert.equal(resultado.error, 'La marca no atiende este dia.');
  });

  it('responde 404 al editar una cita de otra marca', async () => {
    const servicio = new AdminCitaServicio({
      citaRepo: {
        buscarPorId: async () => null,
      },
    });

    const resultado = await servicio.actualizarCita(7, 99, { estado: 'confirmada' });
    assert.equal(resultado.codigoHttp, 404);
    assert.equal(resultado.error, 'Cita no encontrada.');
  });

  it('rechaza cancelar con un origen desconocido', async () => {
    const servicio = new AdminCitaServicio({
      citaRepo: {
        buscarPorId: async () => ({
          fecha: '2030-06-17',
          hora_inicio: '10:00:00',
          estado: 'pendiente',
          servicio_id: 2,
          notas_internas: null,
        }),
      },
    });

    const resultado = await servicio.actualizarCita(7, 4, {
      estado: 'cancelada',
      cancelada_por: 'desconocido',
    });

    assert.equal(resultado.codigoHttp, 422);
    assert.equal(resultado.error, 'Origen de cancelacion invalido.');
  });

  it('no cancela una cita que ya se atendio', async () => {
    const servicio = new AdminCitaServicio({
      citaRepo: {
        buscarPorId: async () => ({
          fecha: '2026-12-16',
          hora_inicio: '18:15:00',
          estado: 'completada',
          servicio_id: 2,
          notas_internas: null,
        }),
      },
    });

    const resultado = await servicio.cancelarCita(7, 4);
    assert.equal(resultado.codigoHttp, 409);
    assert.equal(resultado.error, 'Esta cita ya no se puede cancelar.');
  });
});

describe('AdminClienteServicio', () => {
  it('rechaza un cliente sin nombre ni telefono', async () => {
    const servicio = new AdminClienteServicio({
      buscarPorTelefono: async () => {
        throw new Error('No debe buscar');
      },
    });

    const resultado = await servicio.crear(7, { correo: 'no-es-correo' });
    assert.equal(resultado.codigoHttp, 422);
    assert.ok(resultado.errores.nombre);
    assert.ok(resultado.errores.telefono);
    assert.ok(resultado.errores.correo);
  });

  it('no crea otro cliente con el mismo telefono de la marca', async () => {
    const servicio = new AdminClienteServicio({
      buscarPorTelefono: async (marcaId, tel) => {
        assert.equal(marcaId, 7);
        assert.equal(tel, '3001234567');
        return { id: 4 };
      },
      crear: async () => {
        throw new Error('No debe crear');
      },
    });

    const resultado = await servicio.crear(7, {
      nombre: 'Ana Ruiz',
      telefono: '3001234567',
    });

    assert.equal(resultado.codigoHttp, 409);
    assert.match(resultado.error, /ese telefono/);
  });

  it('responde 404 si el cliente a editar no es de la marca', async () => {
    const servicio = new AdminClienteServicio({
      buscarPorId: async () => null,
    });

    const resultado = await servicio.actualizar(7, 4, {
      nombre: 'Ana Ruiz',
      telefono: '3001234567',
    });

    assert.equal(resultado.codigoHttp, 404);
  });
});
