import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { ReservaServicio } from '../../src/servicios/reservaServicio.js';

function servicioSoloValidacion() {
  return new ReservaServicio({
    marcaRepo: {
      buscarPorIdCompleto: async () => {
        throw new Error('No debe consultar BD en validacion');
      },
    },
    estilistaRepo: {
      listarActivos: async () => {
        throw new Error('No debe listar estilistas en validacion');
      },
    },
  });
}

describe('ReservaServicio.crearReservaPublica', () => {
  it('valida campos obligatorios sin consultar la BD', async () => {
    const servicio = servicioSoloValidacion();
    const resultado = await servicio.crearReservaPublica({});

    assert.equal(resultado.codigoHttp, 422);
    assert.ok(resultado.error);
    assert.ok(resultado.errores.marca_id);
    assert.ok(resultado.errores.servicio_id);
    assert.ok(resultado.errores.nombre);
    assert.ok(resultado.errores.correo);
  });

  it('exige el correo de la clienta', async () => {
    const servicio = servicioSoloValidacion();
    const resultado = await servicio.crearReservaPublica({
      marca_id: 1,
      servicio_id: 2,
      fecha: '2030-06-15',
      hora_inicio: '10:00',
      nombre: 'Cliente Test',
      telefono: '3001234567',
    });

    assert.equal(resultado.codigoHttp, 422);
    assert.equal(resultado.errores.correo, 'Escribe tu correo para enviarte la confirmacion.');
  });

  it('rechaza correo invalido antes de persistir', async () => {
    const servicio = servicioSoloValidacion();
    const resultado = await servicio.crearReservaPublica({
      marca_id: 1,
      servicio_id: 2,
      fecha: '2030-06-15',
      hora_inicio: '10:00',
      nombre: 'Cliente Test',
      telefono: '3001234567',
      correo: 'correo-mal-formado',
    });

    assert.equal(resultado.codigoHttp, 422);
    assert.ok(resultado.errores.correo);
  });

  it('rechaza fechas pasadas antes de persistir', async () => {
    const servicio = new ReservaServicio({
      marcaRepo: {
        buscarPorIdCompleto: async () => ({
          id: 1,
          configuracion_json: {
            whatsapp_api: { codigo_pais: '57' },
            zona_horaria: 'America/Bogota',
          },
        }),
      },
      estilistaRepo: {
        listarActivos: async () => {
          throw new Error('No debe listar estilistas en validacion');
        },
      },
    });
    const resultado = await servicio.crearReservaPublica({
      marca_id: 1,
      servicio_id: 2,
      fecha: '2020-01-01',
      hora_inicio: '10:00',
      nombre: 'Cliente Test',
      telefono: '3001234567',
      correo: 'cliente@ejemplo.com',
    });

    assert.equal(resultado.codigoHttp, 422);
    assert.match(resultado.error, /pasadas/i);
  });

  it('exige estilista cuando la marca tiene equipo activo', async () => {
    const servicio = new ReservaServicio({
      marcaRepo: {
        buscarPorIdCompleto: async () => ({ id: 1, activa: 1 }),
      },
      estilistaRepo: {
        listarActivos: async () => [{ id: 8, nombre: 'Ana' }],
      },
    });

    const resultado = await servicio.crearReservaPublica({
      marca_id: 1,
      servicio_id: 2,
      fecha: '2030-06-15',
      hora_inicio: '10:00',
      nombre: 'Cliente Test',
      telefono: '3001234567',
      correo: 'cliente@ejemplo.com',
    });

    assert.equal(resultado.codigoHttp, 422);
    assert.ok(resultado.errores.estilista_id);
  });

  it('responde 409 si el horario ya no esta en disponibilidad', async () => {
    const servicio = new ReservaServicio({
      marcaRepo: {
        buscarPorIdCompleto: async () => ({
          id: 1,
          activa: 1,
          plan_habilitado: 1,
          horarios_json: {
            sabado: { apertura: '10:00', cierre: '19:00', bloqueos: [] },
          },
        }),
        buscarPorId: async () => ({ id: 1, slug: 'luna' }),
      },
      servicioRepo: {
        buscarActivoPorId: async () => ({
          id: 2,
          nombre: 'Manicure',
          duracion_minutos: 60,
          precio: 50000,
        }),
      },
      estilistaRepo: {
        listarActivos: async () => [],
      },
      calendario: {
        // no usado si obtenerDisponibilidad usa repos internos
      },
    });

    // Forzar disponibilidad vacia de ese slot via spy del metodo
    servicio.obtenerDisponibilidad = async () => ({
      horarios: ['11:00', '12:00'],
    });

    const resultado = await servicio.crearReservaPublica({
      marca_id: 1,
      servicio_id: 2,
      fecha: '2030-06-15',
      hora_inicio: '10:00',
      nombre: 'Cliente Test',
      telefono: '3001234567',
      correo: 'cliente@ejemplo.com',
    });

    assert.equal(resultado.codigoHttp, 409);
    assert.match(resultado.error, /ya no esta disponible/i);
  });
});

describe('ReservaServicio.confirmarAsistenciaPublica', () => {
  it('responde 404 si el slug no es de esa cita', async () => {
    const servicio = new ReservaServicio({
      reservaRepo: {
        buscarPorCodigo: async () => ({
          id: 9,
          marca_id: 1,
          marca_slug: 'luna',
          estado: 'pendiente',
        }),
        actualizar: async () => {
          throw new Error('No debe confirmar');
        },
      },
    });

    const resultado = await servicio.confirmarAsistenciaPublica('ABC123', 'otra-tienda');
    assert.equal(resultado.codigoHttp, 404);
    assert.equal(resultado.error, 'Reserva no encontrada.');
  });

  it('confirma una cita pendiente de esa tienda', async () => {
    let actualizada = null;
    const servicio = new ReservaServicio({
      reservaRepo: {
        buscarPorCodigo: async () => ({
          id: 9,
          marca_id: 1,
          marca_slug: 'luna',
          estado: 'pendiente',
          cliente_nombre: 'Ana',
          cliente_telefono: '3001234567',
          servicio_nombre: 'Manicure',
          nombre_comercial: 'Luna Nails',
          fecha: '2030-06-15',
          hora_inicio: '10:00:00',
          codigo_confirmacion: 'ABC123',
        }),
        actualizar: async (_pool, marcaId, citaId, datos) => {
          actualizada = { marcaId, citaId, datos };
          return true;
        },
      },
    });
    servicio.obtenerPorCodigo = async () => ({
      cita: { codigo: 'ABC123', estado: 'confirmada', marca: { slug: 'luna' } },
    });

    const resultado = await servicio.confirmarAsistenciaPublica('abc123', 'luna');
    assert.equal(resultado.yaConfirmada, false);
    assert.equal(actualizada.marcaId, 1);
    assert.equal(actualizada.citaId, 9);
    assert.equal(actualizada.datos.estado, 'confirmada');
    assert.equal(resultado.confirmacion.cita.estado, 'confirmada');
  });
});

describe('ReservaServicio.resolverEstilistaReserva', () => {
  it('acepta estilista activa de la marca', async () => {
    const servicio = new ReservaServicio({
      estilistaRepo: {
        listarActivos: async () => [
          { id: 3, nombre: 'Ana' },
          { id: 5, nombre: 'Lu' },
        ],
      },
    });

    const r = await servicio.resolverEstilistaReserva(1, 5);
    assert.equal(r.estilistaId, 5);
    assert.equal(r.estilista.nombre, 'Lu');
  });

  it('rechaza estilista de otra marca / inexistente', async () => {
    const servicio = new ReservaServicio({
      estilistaRepo: {
        listarActivos: async () => [{ id: 3, nombre: 'Ana' }],
      },
    });

    const r = await servicio.resolverEstilistaReserva(1, 99);
    assert.equal(r.codigoHttp, 422);
  });
});
