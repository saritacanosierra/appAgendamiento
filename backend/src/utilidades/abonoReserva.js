// @ts-check
import { texto } from './sanitizador.js';

/**
 * @typedef {import('../tipos/dominio.js').AbonoConfig} AbonoConfig
 * @typedef {import('../tipos/dominio.js').AbonoPublico} AbonoPublico
 */

export const ABONO_MONTO_DEFAULT = 10000;
export const ABONO_MONTO_MAX = 5000000;

/**
 * @param {unknown} valor
 * @returns {number | null}
 */
function monto(valor) {
  if (valor === null || valor === undefined || valor === '') return null;
  const n = Number(valor);
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.round(n * 100) / 100;
}

/**
 * @param {Record<string, any> | null | undefined} configuracionJson
 * @returns {AbonoConfig}
 */
export function leerAbonoDesdeJson(configuracionJson) {
  const raw = configuracionJson?.abono;
  if (!raw || typeof raw !== 'object') {
    return {
      requiereAbono: false,
      monto: ABONO_MONTO_DEFAULT,
      entidad: '',
      numeroCuenta: '',
      titular: '',
    };
  }

  return {
    requiereAbono: Boolean(raw.requiere_abono ?? raw.requiereAbono),
    monto: monto(raw.monto) ?? ABONO_MONTO_DEFAULT,
    entidad: String(raw.entidad ?? '').trim(),
    numeroCuenta: String(raw.numero_cuenta ?? raw.numeroCuenta ?? '').trim(),
    titular: String(raw.titular ?? '').trim(),
  };
}

/**
 * @param {Record<string, any> | null | undefined} configuracionJson
 * @returns {AbonoPublico}
 */
export function mapearAbonoPublico(configuracionJson) {
  const abono = leerAbonoDesdeJson(configuracionJson);
  if (!abono.requiereAbono) {
    return { requiereAbono: false };
  }

  return {
    requiereAbono: true,
    monto: abono.monto,
    entidad: abono.entidad,
    numeroCuenta: abono.numeroCuenta,
    titular: abono.titular,
  };
}

/**
 * @param {Record<string, any>} datos
 */
export function validarAbonoConfig(datos) {
  const traeFlag =
    datos.requiere_abono !== undefined
    || datos.requiereAbono !== undefined
    || datos.abono_monto !== undefined
    || datos.abonoMonto !== undefined
    || datos.abono_entidad !== undefined
    || datos.abonoEntidad !== undefined
    || datos.abono_numero_cuenta !== undefined
    || datos.abonoNumeroCuenta !== undefined
    || datos.abono_titular !== undefined
    || datos.abonoTitular !== undefined;

  if (!traeFlag) return { trae: false };

  const requiere = Boolean(
    datos.requiere_abono ?? datos.requiereAbono ?? false
  );

  if (!requiere) {
    return {
      trae: true,
      abono: {
        requiere_abono: false,
        monto: ABONO_MONTO_DEFAULT,
        entidad: '',
        numero_cuenta: '',
        titular: '',
      },
    };
  }

  const montoFinal = monto(datos.abono_monto ?? datos.abonoMonto);
  if (montoFinal === null || montoFinal < 1) {
    return { trae: true, error: 'Indica el valor del abono (minimo $1).' };
  }
  if (montoFinal > ABONO_MONTO_MAX) {
    return { trae: true, error: 'El valor del abono es demasiado alto.' };
  }

  const entidad = texto(datos.abono_entidad ?? datos.abonoEntidad)?.trim() || '';
  const numeroCuenta = texto(datos.abono_numero_cuenta ?? datos.abonoNumeroCuenta)?.trim() || '';
  const titular = texto(datos.abono_titular ?? datos.abonoTitular, { capitalizar: 'palabras' })?.trim() || '';

  if (!entidad) {
    return { trae: true, error: 'Indica la entidad o plataforma de pago (Nequi, Bancolombia, etc.).' };
  }
  if (!numeroCuenta) {
    return { trae: true, error: 'Indica el numero de cuenta o celular de la transferencia.' };
  }
  if (!titular) {
    return { trae: true, error: 'Indica el titular de la cuenta.' };
  }

  return {
    trae: true,
    abono: {
      requiere_abono: true,
      monto: montoFinal,
      entidad,
      numero_cuenta: numeroCuenta,
      titular,
    },
  };
}

/**
 * @param {unknown} ruta
 * @param {number | string | null | undefined} [marcaId]
 * @returns {boolean}
 */
export function esRutaComprobanteValida(ruta, marcaId) {
  const valor = String(ruta ?? '').trim();
  if (!valor) return false;
  if (valor.length > 500) return false;

  const esHttp = /^https?:\/\//i.test(valor);
  const esLocal = valor.startsWith('/subidas/comprobantes/');
  if (!esHttp && !esLocal) return false;

  if (marcaId) {
    const marcaEnNombre = new RegExp(`[-/]${Number(marcaId)}-\\d{10,}`);
    if (!marcaEnNombre.test(valor)) return false;
  }

  return true;
}
