import { pool } from '../configuracion/baseDatos.js';

export class PushSuscripcionRepositorio {
  async upsert({ marcaId, usuarioId, endpoint, p256dh, auth, userAgent }) {
    const [resultado] = await pool.execute(
      `INSERT INTO push_suscripciones
         (marca_id, usuario_id, endpoint, p256dh, auth, user_agent)
       VALUES (?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         marca_id = VALUES(marca_id),
         usuario_id = VALUES(usuario_id),
         p256dh = VALUES(p256dh),
         auth = VALUES(auth),
         user_agent = VALUES(user_agent),
         updated_at = CURRENT_TIMESTAMP`,
      [
        marcaId,
        usuarioId ?? null,
        endpoint,
        p256dh,
        auth,
        userAgent ? String(userAgent).slice(0, 255) : null,
      ]
    );
    return resultado.insertId || resultado.affectedRows;
  }

  async listarPorMarca(marcaId) {
    const [filas] = await pool.execute(
      `SELECT id, marca_id, usuario_id, endpoint, p256dh, auth
       FROM push_suscripciones
       WHERE marca_id = ?`,
      [marcaId]
    );
    return filas;
  }

  async eliminarPorEndpoint(endpoint) {
    const [resultado] = await pool.execute(
      `DELETE FROM push_suscripciones WHERE endpoint = ?`,
      [endpoint]
    );
    return resultado.affectedRows > 0;
  }

  async eliminarPorMarcaYEndpoint(marcaId, endpoint) {
    const [resultado] = await pool.execute(
      `DELETE FROM push_suscripciones WHERE marca_id = ? AND endpoint = ?`,
      [marcaId, endpoint]
    );
    return resultado.affectedRows > 0;
  }
}
