import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { RecordatorioWhatsappServicio } from '../../src/servicios/recordatorioWhatsappServicio.js';

function fechaHoraLocal(msDesdeAhora) {
  const inicio = new Date(Date.now() + msDesdeAhora);
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Bogota',
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
  const partes = Object.fromEntries(
    fmt.formatToParts(inicio)
      .filter((parte) => parte.type !== 'literal')
      .map((parte) => [parte.type, parte.value])
  );
  if (partes.hour === '24') partes.hour = '00';
  return {
    fecha: `${partes.year}-${partes.month}-${partes.day}`,
    hora: `${partes.hour}:${partes.minute}`,
  };
}

function filaCandidata(opciones = {}) {
  const { fecha, hora } = fechaHoraLocal(4 * 60 * 60 * 1000);

  return {
    id: opciones.id ?? 99,
    marca_id: 1,
    marca_slug: 'luna-nails',
    nombre_comercial: 'Luna Nails',
    marca_direccion: 'Calle 1',
    cliente_nombre: 'Cliente Test',
    cliente_telefono: '5512345678',
    servicio_nombre: 'Manicure',
    codigo_confirmacion: 'ABC123',
    fecha,
    hora_inicio: `${hora}:00`,
    configuracion_json: {
      whatsapp_api: { codigo_pais: '57' },
      zona_horaria: 'America/Bogota',
    },
    ...opciones,
  };
}

describe('RecordatorioWhatsappServicio', () => {
  it('omite procesamiento si esta deshabilitado', async () => {
    const servicio = new RecordatorioWhatsappServicio({
      reservaRepo: {
        listarPendientesRecordatorioWhatsapp: async () => {
          throw new Error('No debe consultar BD');
        },
      },
    });

    const resultado = await servicio.procesarPendientes({ habilitado: false });
    assert.equal(resultado.omitido, true);
    assert.equal(resultado.motivo, 'recordatorio_deshabilitado');
  });

  it('procesa candidatas en ventana y marca como enviadas', async () => {
    const fila = filaCandidata();
    let marcada = false;

    const servicio = new RecordatorioWhatsappServicio({
      reservaRepo: {
        listarPendientesRecordatorioWhatsapp: async () => [fila],
        marcarRecordatorioWhatsappEnviado: async (id) => {
          assert.equal(id, fila.id);
          marcada = true;
        },
      },
      whatsappMarca: {
        obtenerCredenciales: async () => ({
          marcaId: 1,
          configurado: false,
        }),
      },
      whatsapp: {
        enviarRecordatorioCita: async () => ({ omitido: true, motivo: 'whatsapp_marca_no_configurado' }),
      },
    });

    const resultado = await servicio.procesarPendientes({
      habilitado: true,
      horasAntes: 4,
      ventanaMinutos: 60,
    });

    assert.equal(resultado.revisadas, 1);
    assert.equal(resultado.candidatas, 1);
    assert.equal(resultado.omitidas, 1);
    assert.equal(resultado.enviadas, 0);
    assert.equal(marcada, true);
  });

  it('ignora citas fuera de la ventana de recordatorio', async () => {
    const filaLejana = filaCandidata({
      fecha: '2099-12-31',
      hora_inicio: '10:00:00',
    });

    const servicio = new RecordatorioWhatsappServicio({
      reservaRepo: {
        listarPendientesRecordatorioWhatsapp: async () => [filaLejana],
        marcarRecordatorioWhatsappEnviado: async () => {
          throw new Error('No debe marcar citas fuera de ventana');
        },
      },
      whatsappMarca: {
        obtenerCredenciales: async () => ({ marcaId: 1, configurado: false }),
      },
      whatsapp: {
        enviarRecordatorioCita: async () => ({ enviado: true }),
      },
    });

    const resultado = await servicio.procesarPendientes({
      habilitado: true,
      horasAntes: 4,
      ventanaMinutos: 10,
    });

    assert.equal(resultado.revisadas, 1);
    assert.equal(resultado.candidatas, 0);
    assert.equal(resultado.enviadas, 0);
  });

  it('cuenta el error de la API y no marca la cita como enviada', async () => {
    const fila = filaCandidata();
    let marcada = false;

    const servicio = new RecordatorioWhatsappServicio({
      reservaRepo: {
        listarPendientesRecordatorioWhatsapp: async () => [fila],
        marcarRecordatorioWhatsappEnviado: async () => {
          marcada = true;
        },
      },
      whatsappMarca: {
        obtenerCredenciales: async () => ({ marcaId: 1, configurado: true }),
      },
      whatsapp: {
        enviarRecordatorioCita: async () => {
          throw new Error('Template not found');
        },
      },
    });

    const resultado = await servicio.procesarPendientes({
      habilitado: true,
      horasAntes: 4,
      ventanaMinutos: 60,
    });

    assert.equal(resultado.errores, 1);
    assert.equal(resultado.enviadas, 0);
    assert.equal(marcada, false);
  });

  it('sigue con la siguiente cita si una falla', async () => {
    const falla = filaCandidata({ id: 1, codigo_confirmacion: 'FALLA' });
    const bien = filaCandidata({ id: 2, codigo_confirmacion: 'BIEN' });
    const marcadas = [];

    const servicio = new RecordatorioWhatsappServicio({
      reservaRepo: {
        listarPendientesRecordatorioWhatsapp: async () => [falla, bien],
        marcarRecordatorioWhatsappEnviado: async (id) => {
          marcadas.push(id);
        },
      },
      whatsappMarca: {
        obtenerCredenciales: async () => ({ marcaId: 1, configurado: true }),
      },
      whatsapp: {
        enviarRecordatorioCita: async ({ codigo }) => {
          if (codigo === 'FALLA') throw new Error('Rate limit');
          return { enviado: true };
        },
      },
    });

    const resultado = await servicio.procesarPendientes({
      habilitado: true,
      horasAntes: 4,
      ventanaMinutos: 60,
    });

    assert.equal(resultado.errores, 1);
    assert.equal(resultado.enviadas, 1);
    assert.deepEqual(marcadas, [bien.id]);
  });
});
