import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import express from 'express';
import request from 'supertest';
import { crearApp } from '../../src/app.js';
import { pool, limitarEsperaEnCola } from '../../src/configuracion/baseDatos.js';
import { ReservaServicio } from '../../src/servicios/reservaServicio.js';
import { notificacionServicio } from '../../src/servicios/notificacionServicio.js';
import { googleCalendarServicio } from '../../src/servicios/googleCalendarServicio.js';
import { premioPuntosServicio } from '../../src/servicios/premioPuntosServicio.js';
import { avisosConfirmacionServicio } from '../../src/servicios/avisosConfirmacionServicio.js';
import { conLiberacionTemprana, crearTurnos, mapearConLimite } from '../../src/utilidades/controlCarga.js';
import { crearCache } from '../../src/utilidades/cacheLecturas.js';
import { limitarConcurrencia, obtenerIp } from '../../src/middlewares/limitarTasa.js';
import { parchearRouterAsync } from '../../src/middlewares/manejoErrores.js';
import { cachearRespuestaPublica, invalidarCacheAlEscribir } from '../../src/middlewares/cacheRespuestasPublicas.js';
import { crearMockNext, crearMockReq, crearMockRes } from '../helpers/mockHttp.js';

const pausa = (ms) => new Promise((r) => setTimeout(r, ms));

function poolSimulado(limite) {
  const estado = { libres: limite, rollbacks: 0 };
  const cola = [];
  const tomar = async () => {
    if (estado.libres > 0) estado.libres -= 1;
    else await new Promise((r) => cola.push(r));
    return {
      beginTransaction: async () => {},
      commit: async () => {},
      rollback: async () => { estado.rollbacks += 1; },
      execute: async () => [[{ id: 1 }]],
      release: () => {
        const siguiente = cola.shift();
        if (siguiente) siguiente();
        else estado.libres += 1;
      },
    };
  };
  const consultar = async (valor) => {
    const c = await tomar();
    await pausa(2);
    c.release();
    return valor;
  };
  return { estado, tomar, consultar };
}

describe('control de carga', () => {
  it('60 reservas simultaneas con 5 conexiones terminan sin bloquearse', async (t) => {
    const sim = poolSimulado(5);
    let id = 0;
    t.mock.method(pool, 'getConnection', sim.tomar);
    t.mock.method(notificacionServicio, 'registrarNuevaCita', () => sim.consultar());
    t.mock.method(googleCalendarServicio, 'sincronizarCita', () => sim.consultar());
    t.mock.method(premioPuntosServicio, 'reservarSiAlcanza', () => sim.consultar(null));
    t.mock.method(avisosConfirmacionServicio, 'enviarTrasReserva', () => sim.consultar({ resultados: [] }));

    const marca = { id: 1, slug: 'luna', nombre_comercial: 'Luna', activa: 1, plan_habilitado: 1 };
    const servicio = new ReservaServicio({
      marcaRepo: { buscarPorIdCompleto: async () => marca, buscarPorId: async () => marca },
      servicioRepo: { buscarActivoPorId: async () => ({ id: 3, nombre: 'Manicure', duracion_minutos: 60, precio: 50000 }) },
      clienteRepo: {
        buscarPorTelefono: async (_m, _t, conexion) => (conexion ? null : sim.consultar(null)),
        crear: async () => 2,
      },
      reservaRepo: { existeSolapamiento: async () => false, crear: async () => { id += 1; return id; } },
      estilistaRepo: { listarActivos: async () => [] },
      seleccionTelefonoRepo: { copiarACita: () => sim.consultar() },
    });
    servicio.obtenerDisponibilidad = async () => ({ horarios: ['10:00'] });
    servicio.seleccionRepo = new Proxy({}, { get: () => () => sim.consultar([]) });

    const entrada = { marca_id: 1, servicio_id: 3, fecha: '2030-06-15', hora_inicio: '10:00', nombre: 'Ana', telefono: '3001234567', correo: 'ana@ejemplo.com' };
    const resultados = await Promise.race([
      Promise.all(Array.from({ length: 60 }, () => servicio.crearReservaPublica(entrada))),
      pausa(5000).then(() => 'bloqueado'),
    ]);
    assert.notEqual(resultados, 'bloqueado');
    assert.ok(resultados.every((r) => r.confirmacion?.cita?.id));
    assert.equal(sim.estado.libres, 5);
  });

  it('no toca una conexion ya devuelta al pool', async () => {
    let liberaciones = 0;
    let rollbacks = 0;
    const c = conLiberacionTemprana({ release: () => { liberaciones += 1; }, rollback: async () => { rollbacks += 1; } });
    c.release();
    await c.rollback();
    c.release();
    assert.equal(liberaciones, 1);
    assert.equal(rollbacks, 0);
  });

  it('corta la espera en la cola y devuelve la conexion tardia', async () => {
    let entregar;
    const base = { _freeConnections: [], _allConnections: [1], config: { connectionLimit: 1 }, getConnection: (cb) => { entregar = cb; } };
    limitarEsperaEnCola(base, 10);
    const err = await new Promise((r) => base.getConnection(r));
    assert.match(err.message, /queue limit/i);
    let devuelta = false;
    entregar(null, { release: () => { devuelta = true; } });
    assert.equal(devuelta, true);
  });

  it('respeta el maximo de tareas paralelas', async () => {
    let activas = 0;
    let pico = 0;
    const tarea = async (v) => { activas += 1; pico = Math.max(pico, activas); await pausa(3); activas -= 1; return v; };
    assert.deepEqual(await mapearConLimite([1, 2, 3, 4, 5, 6], tarea, 2), [1, 2, 3, 4, 5, 6]);
    assert.equal(pico, 2);
    pico = 0;
    const turno = crearTurnos(2);
    await Promise.all([1, 2, 3, 4, 5].map((v) => turno(() => tarea(v))));
    assert.equal(pico, 2);
  });

  it('responde 503 cuando hay demasiadas peticiones a la vez', () => {
    const limitar = limitarConcurrencia({ max: 1 });
    const crearRes = () => Object.assign(new EventEmitter(), crearMockRes());
    const primera = crearRes();
    limitar(crearMockReq({ path: '/x' }), primera, crearMockNext());
    const segunda = crearRes();
    limitar(crearMockReq({ path: '/x' }), segunda, crearMockNext());
    assert.equal(segunda.statusCode, 503);
    primera.emit('finish');
    const next = crearMockNext();
    const tercera = crearRes();
    limitar(crearMockReq({ path: '/x' }), tercera, next);
    assert.equal(next.wasCalled(), true);
    tercera.emit('close');
  });

  it('agrupa IPv6 y en Render ignora un X-Forwarded-For falso', () => {
    assert.equal(obtenerIp({ headers: {}, ip: '2001:db8:1:2::a' }), obtenerIp({ headers: {}, ip: '2001:db8:1:2:ffff::b' }));
    const previo = process.env.RENDER;
    process.env.RENDER = 'true';
    try {
      assert.equal(obtenerIp({ headers: { 'cf-connecting-ip': '1.1.1.1', 'x-forwarded-for': '9.9.9.9' } }), '1.1.1.1');
    } finally {
      if (previo === undefined) delete process.env.RENDER; else process.env.RENDER = previo;
    }
  });

  it('vaciar descarta una carga que seguia en curso', async () => {
    const cache = crearCache({ prefijo: 'test-vaciar' });
    const vieja = cache.obtener('k', async () => { await pausa(10); return 'viejo'; });
    cache.vaciar();
    await vieja;
    assert.equal(await cache.obtener('k', async () => 'nuevo'), 'nuevo');
  });

  it('cachea lecturas publicas por marca, no guarda errores y se invalida al escribir', async () => {
    let cargas = 0;
    const router = parchearRouterAsync(express.Router());
    router.get('/m/:id', cachearRespuestaPublica(async (req, res) => {
      cargas += 1;
      if (req.params.id === '0') return res.status(404).json({ exito: false });
      if (req.params.id === 'x') throw new Error('fallo');
      return res.json({ exito: true, datos: req.params.id });
    }));
    router.use('/admin', invalidarCacheAlEscribir);
    router.put('/admin/m', (_req, res) => res.json({ exito: true }));
    const app = express().use(router).use((_e, _q, res, _n) => res.status(500).json({ exito: false }));

    await request(app).get('/m/1').expect(200);
    assert.equal((await request(app).get('/m/1')).body.datos, '1');
    assert.equal(cargas, 1);
    assert.equal((await request(app).get('/m/2')).body.datos, '2');
    await request(app).get('/m/0').expect(404);
    await request(app).get('/m/0').expect(404);
    await request(app).get('/m/x').expect(500);
    assert.equal(cargas, 5);
    await request(app).put('/admin/m').expect(200);
    await request(app).get('/m/1').expect(200);
    assert.equal(cargas, 6);
  });

  it('la API real limita la recuperacion de contrasena y recuerda CORS', async () => {
    const app = crearApp();
    const pre = await request(app).options('/api/reservas')
      .set('Origin', 'https://ritualnails.store').set('Access-Control-Request-Method', 'POST');
    assert.equal(pre.headers['access-control-max-age'], '7200');
    await request(app).get('/api/marcas/abc/servicios').expect(422);
    let ultima;
    for (let i = 0; i < 6; i += 1) ultima = await request(app).post('/api/auth/recuperar-contrasena').send({});
    assert.equal(ultima.status, 429);
  });
});
