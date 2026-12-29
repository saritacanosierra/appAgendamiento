import { pool } from '../configuracion/baseDatos.js';
import { conLiberacionTemprana, mapearConLimite } from '../utilidades/controlCarga.js';
import { ReservaRepositorio, ServicioRepositorio } from '../repositorios/index.js';
import { CitaDisenosGaleriaRepositorio } from '../repositorios/citaDisenosGaleriaRepositorio.js';
import { adjuntarDisenosGaleriaACitas } from '../utilidades/adjuntarDisenosGaleria.js';
import { mapearCitaAdmin } from '../utilidades/mapeadorCitas.js';
import { esFechaValida } from '../utilidades/fechaHora.js';
import { entero, texto } from '../utilidades/sanitizador.js';
import { premioPuntosServicio } from './premioPuntosServicio.js';
import { precioConDescuento } from '../utilidades/premioPuntos.js';

function monto(valor) {
  if (valor === null || valor === undefined || valor === '') return 0;
  const n = Number(valor);
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : 0;
}

function mapearCitaAtencion(fila) {
  const cita = mapearCitaAdmin(fila);
  if (!cita) return null;

  let extras = [];
  if (fila.extras_json) {
    try {
      extras = typeof fila.extras_json === 'string' ? JSON.parse(fila.extras_json) : fila.extras_json;
    } catch {
      extras = [];
    }
  }

  return {
    ...cita,
    facturacion: {
      precioBase: fila.precio_base != null ? Number(fila.precio_base) : null,
      precioAdicional: Number(fila.precio_adicional ?? 0),
      precioFinal: fila.precio_final != null ? Number(fila.precio_final) : null,
      duracionRealMinutos: fila.duracion_real_minutos != null ? Number(fila.duracion_real_minutos) : null,
      extras,
      confirmadaPrestacion: Boolean(fila.confirmada_prestacion),
      cerradaAt: fila.cerrada_at ?? null,
    },
  };
}

function cantidadExtra(valor) {
  const n = entero(valor);
  if (!n || n < 1) return 1;
  return Math.min(99, n);
}

async function resolverExtras(marcaId, extrasRaw, servicioRepo) {
  if (!Array.isArray(extrasRaw)) return [];

  const resueltos = [];

  for (const item of extrasRaw) {
    let concepto = texto(item?.concepto ?? item?.descripcion)?.trim();
    let montoFinal = monto(item?.monto);
    const servicioId = entero(item?.servicio_id ?? item?.servicioId);
    const cantidad = cantidadExtra(item?.cantidad);

    if (servicioId) {
      const servicio = await servicioRepo.buscarPorId(marcaId, servicioId);
      if (servicio?.tipo === 'adicional') {
        const precioUnitario = monto(servicio.precio);
        concepto = concepto || texto(servicio.nombre)?.trim();
        montoFinal = precioUnitario * cantidad;
        if (concepto && montoFinal > 0) {
          resueltos.push({
            concepto: cantidad > 1 ? `${concepto} × ${cantidad}` : concepto,
            monto: montoFinal,
            cantidad,
            precioUnitario,
          });
        }
        continue;
      }
    }

    if (concepto && montoFinal > 0) {
      resueltos.push({ concepto, monto: montoFinal });
    }
  }

  return resueltos;
}

export class AtencionServicio {
  constructor(deps = {}) {
    this.citaRepo = deps.citaRepo ?? new ReservaRepositorio();
    this.servicioRepo = deps.servicioRepo ?? new ServicioRepositorio();
    this.seleccionRepo = deps.seleccionRepo ?? new CitaDisenosGaleriaRepositorio();
  }

  async listarCitasAtencion(marcaId, fecha) {
    const fechaFinal = fecha || new Date().toISOString().slice(0, 10);

    if (!esFechaValida(fechaFinal)) {
      return { error: 'Fecha invalida.', codigoHttp: 422 };
    }

    await this.citaRepo.reabrirCitasSinPrestacion(marcaId);
    const filas = await this.citaRepo.listarParaAtencion(marcaId, fechaFinal);
    const citas = await adjuntarDisenosGaleriaACitas(
      filas.map(mapearCitaAtencion).filter(Boolean),
      marcaId,
      this.seleccionRepo
    );

    const premios = await mapearConLimite(citas, (cita) => premioPuntosServicio.porCita(marcaId, cita.id));
    citas.forEach((cita, indice) => {
      const premio = premios[indice];
      if (premio) cita.descuentoPremio = { porcentaje: Number(premio.porcentaje) };
    });

    const pendientes = citas.filter((c) => ['pendiente', 'confirmada'].includes(c.estado));
    const atendidas = citas.filter((c) => c.estado === 'completada' && c.facturacion.confirmadaPrestacion);

    return {
      fecha: fechaFinal,
      pendientes,
      atendidas,
      resumen: {
        pendientes: pendientes.length,
        atendidas: atendidas.length,
        ingresoAtendido: atendidas.reduce(
          (sum, c) => sum + (c.facturacion.precioFinal ?? c.servicio.precio ?? 0),
          0
        ),
      },
    };
  }

  async cerrarServicio(marcaId, citaId, datos) {
    const cita = await this.citaRepo.buscarPorId(marcaId, citaId);

    if (!cita) {
      return { error: 'Cita no encontrada.', codigoHttp: 404 };
    }

    if (!['pendiente', 'confirmada'].includes(cita.estado)) {
      return { error: 'Esta cita ya fue cerrada o cancelada.', codigoHttp: 409 };
    }

    const duracionMinutos = entero(datos.duracion_minutos ?? datos.duracionMinutos);
    if (!duracionMinutos || duracionMinutos < 1) {
      return { error: 'Indica la duracion real del servicio (minimo 1 minuto).', codigoHttp: 422 };
    }

    if (duracionMinutos > 480) {
      return { error: 'La duracion maxima permitida es de 480 minutos.', codigoHttp: 422 };
    }

    const extras = await resolverExtras(marcaId, datos.extras, this.servicioRepo);
    const precioAdicional = extras.reduce((sum, e) => sum + e.monto, 0);
    const precioBase = Number(cita.precio);
    const premio = await premioPuntosServicio.porCita(marcaId, citaId);
    const bruto = precioBase + precioAdicional;
    const precioFinal = premio ? precioConDescuento(bruto, premio.porcentaje) : bruto;
    const notasInternas = texto(datos.notas_internas ?? datos.notasInternas) || null;

    const conexion = conLiberacionTemprana(await pool.getConnection());
    try {
      await conexion.beginTransaction();

      const actualizado = await this.citaRepo.cerrarServicio(conexion, marcaId, citaId, {
        precioBase,
        precioAdicional,
        precioFinal,
        duracionRealMinutos: duracionMinutos,
        extrasJson: extras.length > 0 ? JSON.stringify(extras) : null,
        notasInternas,
      });

      if (!actualizado) {
        await conexion.rollback();
        return { error: 'No se pudo cerrar la cita.', codigoHttp: 409 };
      }

      await conexion.commit();
      conexion.release(); // Avisos y lecturas posteriores no retienen la conexion.

      const fila = await this.citaRepo.buscarPorId(marcaId, citaId);
      const [citaConDisenos] = await adjuntarDisenosGaleriaACitas(
        [mapearCitaAtencion(fila)].filter(Boolean),
        marcaId,
        this.seleccionRepo
      );
      return { cita: citaConDisenos };
    } catch (err) {
      await conexion.rollback();
      throw err;
    } finally {
      conexion.release();
    }
  }
}

export const atencionServicio = new AtencionServicio();
