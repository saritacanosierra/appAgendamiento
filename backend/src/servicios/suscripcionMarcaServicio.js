import { MarcaPlataformaRepositorio } from '../repositorios/plataformaRepositorio.js';
import { SuscripcionMarcaRepositorio } from '../repositorios/suscripcionMarcaRepositorio.js';
import { notificacionServicio } from './notificacionServicio.js';
import {
  TIPOS_PLAN_VALIDOS,
  calcularVencimiento,
  diasEntre,
  diasRestantesPlan,
  hoyISO,
  sumarDiasISO,
  mapearEstadoSuscripcion,
  planEstaVencido,
  resolverDiasAvisoSuscripcion,
} from '../utilidades/suscripcionMarca.js';
import { texto } from '../utilidades/sanitizador.js';

function mapearHistorial(fila) {
  const monto = fila.monto != null ? Number(fila.monto) : null;
  const diasOtorgados = fila.dias_otorgados != null
    ? Number(fila.dias_otorgados)
    : diasEntre(fila.inicio_en, fila.vence_en);
  const origen = fila.origen === 'manual' || fila.accion === 'cortesia'
    ? 'manual'
    : 'pago';
  const conCosto = monto != null && monto > 0;

  return {
    id: fila.id,
    planTipo: fila.plan_tipo,
    monto,
    inicioEn: fila.inicio_en,
    venceEn: fila.vence_en,
    accion: fila.accion,
    origen,
    diasOtorgados: diasOtorgados != null && diasOtorgados >= 0 ? diasOtorgados : null,
    conCosto,
    etiquetaOrigen: origen === 'manual' ? 'Renovacion manual' : 'Pago',
    etiquetaCosto: origen === 'manual'
      ? (conCosto
        ? `Con costo · $${monto.toLocaleString('es-CO')}`
        : 'Sin costo')
      : (conCosto
        ? `$${monto.toLocaleString('es-CO')}`
        : 'Pago registrado'),
    createdAt: fila.created_at,
  };
}

export class SuscripcionMarcaServicio {
  constructor(deps = {}) {
    this.marcaRepo = deps.marcaRepo ?? new MarcaPlataformaRepositorio();
    this.suscripcionRepo = deps.suscripcionRepo ?? new SuscripcionMarcaRepositorio();
    this.notificaciones = deps.notificaciones ?? notificacionServicio;
  }

  validarTipoPlan(planTipo) {
    const tipo = texto(planTipo);
    if (!TIPOS_PLAN_VALIDOS.includes(tipo)) {
      return { error: 'Tipo de plan invalido.', codigoHttp: 422 };
    }
    return { tipo };
  }

  async iniciarPrueba(marcaId, dias = 8) {
    const marca = await this.marcaRepo.buscarPorId(marcaId);
    if (!marca) return { error: 'Marca no encontrada.', codigoHttp: 404 };
    if (marca.plan_inicio_en || marca.plan_vence_en) {
      return { error: 'Esta cuenta ya uso su prueba gratis.', codigoHttp: 409 };
    }

    const inicioEn = hoyISO();
    const venceEn = sumarDiasISO(inicioEn, dias);
    await this.suscripcionRepo.actualizarPlan(marcaId, {
      planTipo: 'mensual',
      inicioEn,
      venceEn,
      monto: null,
      ultimaFacturacionEn: null,
      planHabilitado: true,
    });
    await this.suscripcionRepo.registrarHistorial({
      marcaId,
      planTipo: 'mensual',
      monto: null,
      inicioEn,
      venceEn,
      accion: 'activacion',
      origen: 'manual',
      diasOtorgados: dias,
    });

    const fila = await this.marcaRepo.buscarPorId(marcaId);
    return { suscripcion: mapearEstadoSuscripcion(fila), venceEn };
  }

  async activarPlan(marcaId, datosEntrada = {}) {
    const marca = await this.marcaRepo.buscarPorId(marcaId);
    if (!marca) return { error: 'Marca no encontrada.', codigoHttp: 404 };

    const tipoOk = this.validarTipoPlan(datosEntrada.plan_tipo ?? datosEntrada.planTipo ?? 'mensual');
    if (tipoOk.error) return tipoOk;

    const inicioEn = texto(datosEntrada.inicio_en ?? datosEntrada.inicioEn) || hoyISO();
    const montoRaw = datosEntrada.monto ?? datosEntrada.plan_monto;
    const monto = montoRaw != null && montoRaw !== '' ? Number(montoRaw) : null;
    const venceEn = calcularVencimiento(inicioEn, tipoOk.tipo);

    await this.suscripcionRepo.actualizarPlan(marcaId, {
      planTipo: tipoOk.tipo,
      inicioEn,
      venceEn,
      monto,
      ultimaFacturacionEn: inicioEn,
      planHabilitado: true,
    });

    const diasPeriodo = diasEntre(inicioEn, venceEn);
    await this.suscripcionRepo.registrarHistorial({
      marcaId,
      planTipo: tipoOk.tipo,
      monto,
      inicioEn,
      venceEn,
      accion: 'activacion',
      origen: monto != null && monto > 0 ? 'pago' : 'manual',
      diasOtorgados: diasPeriodo,
    });

    const fila = await this.marcaRepo.buscarPorId(marcaId);
    return {
      mensaje: 'Plan activado correctamente.',
      marca: fila,
      suscripcion: mapearEstadoSuscripcion(fila),
    };
  }

  async renovarPlan(marcaId, datosEntrada = {}) {
    const marca = await this.marcaRepo.buscarPorId(marcaId);
    if (!marca) return { error: 'Marca no encontrada.', codigoHttp: 404 };

    const tipoOk = this.validarTipoPlan(
      datosEntrada.plan_tipo ?? datosEntrada.planTipo ?? marca.plan_tipo ?? 'mensual'
    );
    if (tipoOk.error) return tipoOk;

    const hoy = hoyISO();
    const baseInicio = marca.plan_vence_en && !planEstaVencido(marca)
      ? marca.plan_vence_en
      : hoy;
    const inicioEn = baseInicio > hoy ? baseInicio : hoy;
    const montoRaw = datosEntrada.monto ?? datosEntrada.plan_monto ?? marca.plan_monto;
    const monto = montoRaw != null && montoRaw !== '' ? Number(montoRaw) : null;
    const venceEn = calcularVencimiento(inicioEn, tipoOk.tipo);

    await this.suscripcionRepo.actualizarPlan(marcaId, {
      planTipo: tipoOk.tipo,
      inicioEn: marca.plan_inicio_en ?? inicioEn,
      venceEn,
      monto,
      ultimaFacturacionEn: hoy,
      planHabilitado: true,
    });

    const diasPeriodo = diasEntre(inicioEn, venceEn);
    await this.suscripcionRepo.registrarHistorial({
      marcaId,
      planTipo: tipoOk.tipo,
      monto,
      inicioEn: hoy,
      venceEn,
      accion: 'renovacion',
      origen: monto != null && monto > 0 ? 'pago' : 'manual',
      diasOtorgados: diasPeriodo,
    });

    const fila = await this.marcaRepo.buscarPorId(marcaId);
    return {
      mensaje: 'Plan renovado correctamente.',
      marca: fila,
      suscripcion: mapearEstadoSuscripcion(fila),
    };
  }

  /**
   * Cortesía del superadmin: habilita la marca N días aunque no haya pagado.
   * Body: { dias: number, sumar?: boolean }
   * - sumar false (default): desde hoy hasta hoy+N
   * - sumar true: suma N días a la fecha de vencimiento vigente (o a hoy si ya venció)
   */
  async otorgarDiasUso(marcaId, datosEntrada = {}) {
    const marca = await this.marcaRepo.buscarPorId(marcaId);
    if (!marca) return { error: 'Marca no encontrada.', codigoHttp: 404 };

    const dias = Number(datosEntrada.dias);
    if (!Number.isInteger(dias) || dias < 1 || dias > 3650) {
      return { error: 'Indica entre 1 y 3650 dias de uso.', codigoHttp: 422 };
    }

    const sumar = Boolean(
      datosEntrada.sumar
      ?? datosEntrada.extender
      ?? datosEntrada.sumar_a_vigente
    );
    const hoy = hoyISO();
    let base = hoy;
    if (sumar && marca.plan_vence_en && !planEstaVencido(marca)) {
      base = marca.plan_vence_en > hoy ? marca.plan_vence_en : hoy;
    }

    const venceEn = sumarDiasISO(base, dias);
    if (!venceEn) {
      return { error: 'No se pudo calcular la fecha de vencimiento.', codigoHttp: 422 };
    }

    const inicioEn = sumar
      ? (marca.plan_inicio_en || hoy)
      : hoy;

    const montoRaw = datosEntrada.monto ?? datosEntrada.plan_monto;
    const monto = montoRaw != null && montoRaw !== '' ? Number(montoRaw) : null;
    if (monto != null && (Number.isNaN(monto) || monto < 0)) {
      return { error: 'El monto no es valido.', codigoHttp: 422 };
    }

    const planTipo = marca.plan_tipo && TIPOS_PLAN_VALIDOS.includes(marca.plan_tipo)
      ? marca.plan_tipo
      : 'mensual';

    await this.suscripcionRepo.actualizarPlan(marcaId, {
      planTipo,
      inicioEn,
      venceEn,
      monto: monto != null && monto > 0 ? monto : null,
      ultimaFacturacionEn: monto != null && monto > 0 ? hoy : null,
      planHabilitado: true,
    });

    await this.marcaRepo.actualizar(marcaId, {
      nombreComercial: marca.nombre_comercial,
      slug: marca.slug,
      telefono: marca.telefono,
      whatsapp: marca.whatsapp,
      direccion: marca.direccion,
      activa: true,
      planHabilitado: true,
    });

    await this.suscripcionRepo.registrarHistorial({
      marcaId,
      planTipo,
      monto: monto != null && monto > 0 ? monto : null,
      inicioEn: hoy,
      venceEn,
      accion: 'cortesia',
      origen: 'manual',
      diasOtorgados: dias,
    });

    const fila = await this.marcaRepo.buscarPorId(marcaId);
    const suscripcion = mapearEstadoSuscripcion(fila);
    const costoTxt = monto != null && monto > 0
      ? `con costo $${monto.toLocaleString('es-CO')}`
      : 'sin costo';
    return {
      mensaje: sumar
        ? `Renovacion manual: +${dias} dias (${costoTxt}). Vence el ${venceEn}.`
        : `Renovacion manual: ${dias} dias (${costoTxt}). Vence el ${venceEn}.`,
      marca: fila,
      suscripcion,
    };
  }

  async listarHistorial(marcaId) {
    const filas = await this.suscripcionRepo.listarHistorial(marcaId);
    return filas.map(mapearHistorial);
  }

  async procesarCicloDiario() {
    const marcas = await this.suscripcionRepo.listarMarcasConVigencia();
    const diasAviso = resolverDiasAvisoSuscripcion();
    let vencidas = 0;
    let avisos = 0;

    for (const marca of marcas) {
      const diasRestantes = diasRestantesPlan(marca);

      if (planEstaVencido(marca)) {
        if (!marca.plan_aviso_vencido_en) {
          await this.suscripcionRepo.marcarAvisoVencidoEnviado(marca.id);
          await this.notificaciones.registrarPlanVencido({
            marcaId: marca.id,
            venceEn: marca.plan_vence_en,
          });
          vencidas += 1;
        } else if (marca.plan_habilitado) {
          await this.suscripcionRepo.marcarPlanVencido(marca.id);
        }
        continue;
      }

      if (diasRestantes == null) continue;

      for (const dias of diasAviso) {
        if (diasRestantes !== dias) continue;
        const yaEnviado = await this.suscripcionRepo.avisoYaEnviado(marca, dias);
        if (yaEnviado) continue;

        await this.suscripcionRepo.registrarAvisoEnviado(marca.id, dias);
        await this.notificaciones.registrarPlanPorVencer({
          marcaId: marca.id,
          diasRestantes: dias,
          venceEn: marca.plan_vence_en,
        });
        avisos += 1;
      }
    }

    return { vencidas, avisos, revisadas: marcas.length };
  }
}

export const suscripcionMarcaServicio = new SuscripcionMarcaServicio();
