/**
 * Serializa reservas del mismo día/estilista dentro de una transacción.
 * ON DUPLICATE KEY UPDATE toma un bloqueo exclusivo desde el inicio: evita la carrera
 * cuando aún no hay citas y el bloqueo mutuo que causaba INSERT IGNORE con varias reservas a la vez.
 */
export function claveEstilistaCandado(estilistaId) {
  const n = Number(estilistaId);
  return Number.isFinite(n) && n > 0 ? Math.trunc(n) : 0;
}

function esTablaCandadosAusente(err) {
  const codigo = Number(err?.errno || err?.code);
  const msg = String(err?.message || err?.sqlMessage || '');
  return codigo === 1146 || /agenda_candados/i.test(msg) && /doesn't exist|no existe/i.test(msg);
}

export async function adquirirCandadoAgendaDia(conexion, { marcaId, fecha, estilistaId = null }) {
  const marca = Number(marcaId);
  const estilistaClave = claveEstilistaCandado(estilistaId);

  if (!marca || !fecha) {
    const error = new Error('Candado de agenda incompleto.');
    error.codigoHttp = 500;
    throw error;
  }

  try {
    await conexion.execute(
      `INSERT INTO agenda_candados (marca_id, fecha, estilista_clave)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE id = id`,
      [marca, fecha, estilistaClave]
    );

    const [filas] = await conexion.execute(
      `SELECT id FROM agenda_candados
       WHERE marca_id = ? AND fecha = ? AND estilista_clave = ?
       LIMIT 1
       FOR UPDATE`,
      [marca, fecha, estilistaClave]
    );

    if (!filas.length) {
      const error = new Error('No se pudo bloquear la agenda. Intenta de nuevo.');
      error.codigoHttp = 503;
      throw error;
    }

    return filas[0].id;
  } catch (err) {
    // Migración 025 pendiente en producción: no bloquear la reserva.
    if (esTablaCandadosAusente(err)) {
      console.warn(
        '[agenda] Falta la tabla agenda_candados. Ejecuta la migracion 025 en MySQL. '
        + 'La reserva continua sin candado concurrente.'
      );
      return null;
    }
    throw err;
  }
}
