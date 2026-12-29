import { pool } from '../configuracion/baseDatos.js';

const SELECT_CITA_BASE = `
  SELECT c.*,
         cl.id AS cliente_id_ref, cl.nombre AS cliente_nombre, cl.telefono AS cliente_telefono, cl.correo AS cliente_correo,
         s.id AS servicio_id_ref, s.nombre AS servicio_nombre, s.duracion_minutos, s.precio
  FROM citas c
  INNER JOIN clientes cl ON cl.id = c.cliente_id
  INNER JOIN servicios s ON s.id = c.servicio_id
  WHERE c.marca_id = ?
`;

const COLUMNAS_ABONO = {
  comprobante_abono_ruta: 'VARCHAR(500) NULL',
  abono_monto: 'DECIMAL(12, 2) NULL',
};

let columnasAbonoListas = null;

async function agregarColumnasAbonoFaltantes(db) {
  const [filas] = await db.query('SHOW COLUMNS FROM citas');
  const existentes = new Set(filas.map((fila) => String(fila.Field).toLowerCase()));
  const faltantes = Object.entries(COLUMNAS_ABONO)
    .filter(([nombre]) => !existentes.has(nombre))
    .map(([nombre, tipo]) => `ADD COLUMN ${nombre} ${tipo}`);
  if (faltantes.length === 0) return;

  try {
    await db.query(`ALTER TABLE citas ${faltantes.join(', ')}`);
  } catch (err) {
    // Otra instancia pudo agregarlas al mismo tiempo.
    if (err?.code !== 'ER_DUP_FIELDNAME') throw err;
  }
}

export class ReservaRepositorio {
  constructor(db = pool) {
    this.db = db;
  }

  /**
   * Aplica la migracion 029 si sigue pendiente.
   * Llamar fuera de una transaccion: ALTER TABLE hace commit implicito.
   */
  async asegurarColumnasAbono() {
    if (this.db !== pool) return agregarColumnasAbonoFaltantes(this.db);
    if (!columnasAbonoListas) {
      columnasAbonoListas = agregarColumnasAbonoFaltantes(pool).catch((err) => {
        columnasAbonoListas = null;
        throw err;
      });
    }
    return columnasAbonoListas;
  }

  async listarOcupadasPorFecha(marcaId, fecha, estilistaId = null) {
    let sql = `SELECT hora_inicio, hora_fin FROM citas
       WHERE marca_id = ? AND fecha = ? AND estado != 'cancelada'`;
    const params = [marcaId, fecha];

    if (estilistaId) {
      sql += ' AND (estilista_id = ? OR estilista_id IS NULL)';
      params.push(estilistaId);
    }

    const [filas] = await pool.execute(sql, params);
    return filas;
  }

  async existeSolapamiento(conexion, marcaId, fecha, horaInicio, horaFin, excluirId = null, estilistaId = null) {
    let sql = `SELECT id FROM citas
       WHERE marca_id = ? AND fecha = ? AND estado != 'cancelada'
         AND hora_inicio < ? AND hora_fin > ?`;
    const params = [marcaId, fecha, horaFin, horaInicio];

    if (estilistaId) {
      sql += ' AND (estilista_id = ? OR estilista_id IS NULL)';
      params.push(estilistaId);
    }

    if (excluirId) {
      sql += ' AND id != ?';
      params.push(excluirId);
    }

    sql += ' LIMIT 1 FOR UPDATE';
    const [filas] = await conexion.execute(sql, params);
    return filas.length > 0;
  }

  async crear(conexion, datos) {
    const columnas = [
      'marca_id', 'cliente_id', 'servicio_id', 'estilista_id', 'codigo_confirmacion',
      'fecha', 'hora_inicio', 'hora_fin', 'estado', 'notas_internas',
    ];
    const valores = [
      datos.marcaId,
      datos.clienteId,
      datos.servicioId,
      datos.estilistaId ?? null,
      datos.codigoConfirmacion,
      datos.fecha,
      datos.horaInicio,
      datos.horaFin,
      datos.estado ?? 'pendiente',
      datos.notasInternas ?? null,
    ];

    // Sin abono no se tocan esas columnas, por si la migracion 029 sigue pendiente.
    if (datos.comprobanteAbonoRuta != null || datos.abonoMonto != null) {
      columnas.push('comprobante_abono_ruta', 'abono_monto');
      valores.push(datos.comprobanteAbonoRuta ?? null, datos.abonoMonto ?? null);
    }

    const [resultado] = await conexion.execute(
      `INSERT INTO citas (${columnas.join(', ')})
       VALUES (${valores.map(() => '?').join(', ')})`,
      valores
    );
    return resultado.insertId;
  }

  async buscarPorCodigo(codigo) {
    const [filas] = await pool.execute(
      `SELECT c.*,
              s.nombre AS servicio_nombre, s.duracion_minutos, s.precio,
              cl.nombre AS cliente_nombre, cl.telefono AS cliente_telefono, cl.correo AS cliente_correo,
              m.nombre_comercial, m.slug AS marca_slug, m.direccion AS marca_direccion,
              m.color_principal, cfg.color_fondo, cfg.color_texto,
              e.nombre AS estilista_nombre
       FROM citas c
       INNER JOIN servicios s ON s.id = c.servicio_id
       INNER JOIN clientes cl ON cl.id = c.cliente_id
       INNER JOIN marcas m ON m.id = c.marca_id
       LEFT JOIN configuraciones_marca cfg ON cfg.marca_id = m.id
       LEFT JOIN estilistas e ON e.id = c.estilista_id AND e.marca_id = c.marca_id
       WHERE c.codigo_confirmacion = ?
       LIMIT 1`,
      [codigo]
    );
    return filas[0] ?? null;
  }

  async buscarPorCodigoYMarca(codigo, marcaId) {
    const [filas] = await pool.execute(
      `SELECT c.*,
              s.nombre AS servicio_nombre, s.duracion_minutos, s.precio,
              cl.nombre AS cliente_nombre, cl.telefono AS cliente_telefono, cl.correo AS cliente_correo,
              m.nombre_comercial, m.slug AS marca_slug, m.direccion AS marca_direccion
       FROM citas c
       INNER JOIN servicios s ON s.id = c.servicio_id
       INNER JOIN clientes cl ON cl.id = c.cliente_id
       INNER JOIN marcas m ON m.id = c.marca_id
       WHERE c.codigo_confirmacion = ? AND c.marca_id = ?
       LIMIT 1`,
      [codigo, marcaId]
    );
    return filas[0] ?? null;
  }

  async listarActivasPorTelefono(marcaId, telefono, corte = null) {
    const usaReloj = Boolean(corte?.fecha && corte?.hora);
    const fechaExpr = usaReloj ? '?' : 'CURDATE()';
    const horaExpr = usaReloj ? '?' : 'CURTIME()';
    const params = [marcaId, telefono];
    if (usaReloj) params.push(corte.fecha, corte.fecha, corte.hora);

    const [filas] = await pool.execute(
      `SELECT c.*,
              s.nombre AS servicio_nombre, s.duracion_minutos, s.precio,
              cl.nombre AS cliente_nombre, cl.telefono AS cliente_telefono, cl.correo AS cliente_correo,
              m.nombre_comercial, m.slug AS marca_slug, m.direccion AS marca_direccion
       FROM citas c
       INNER JOIN servicios s ON s.id = c.servicio_id
       INNER JOIN clientes cl ON cl.id = c.cliente_id
       INNER JOIN marcas m ON m.id = c.marca_id
       WHERE c.marca_id = ? AND cl.telefono = ?
         AND c.estado IN ('pendiente', 'confirmada')
         AND (
           c.fecha > ${fechaExpr}
           OR (c.fecha = ${fechaExpr} AND c.hora_inicio > ${horaExpr})
         )
       ORDER BY c.fecha ASC, c.hora_inicio ASC`,
      params
    );
    return filas;
  }

  async listarParaAtencion(marcaId, fecha) {
    const [filas] = await pool.execute(
      `${SELECT_CITA_BASE}
         AND c.fecha = ?
         AND c.estado != 'cancelada'
         AND (
           c.estado IN ('pendiente', 'confirmada')
           OR (c.estado = 'completada' AND c.confirmada_prestacion = 1)
         )
       ORDER BY c.hora_inicio ASC`,
      [marcaId, fecha]
    );
    return filas;
  }

  async cerrarServicio(conexion, marcaId, citaId, datos) {
    const db = conexion ?? pool;
    const [resultado] = await db.execute(
      `UPDATE citas SET
         estado = 'completada',
         confirmada_prestacion = 1,
         precio_base = ?,
         precio_adicional = ?,
         precio_final = ?,
         duracion_real_minutos = ?,
         extras_json = ?,
         cerrada_at = NOW(),
         notas_internas = COALESCE(?, notas_internas)
       WHERE id = ? AND marca_id = ? AND estado IN ('pendiente', 'confirmada')`,
      [
        datos.precioBase,
        datos.precioAdicional,
        datos.precioFinal,
        datos.duracionRealMinutos,
        datos.extrasJson,
        datos.notasInternas,
        citaId,
        marcaId,
      ]
    );
    return resultado.affectedRows > 0;
  }

  /**
   * Reabre citas que se cerraron solas al pasar la hora.
   * Solo cuenta como atendida la que se cierra con Atender cita.
   */
  async reabrirCitasSinPrestacion(marcaId = null) {
    let sql = `UPDATE citas SET estado = 'confirmada'
       WHERE estado = 'completada' AND confirmada_prestacion = 0`;
    const params = [];

    if (marcaId) {
      sql += ' AND marca_id = ?';
      params.push(marcaId);
    }

    const [resultado] = await pool.execute(sql, params);
    return resultado.affectedRows;
  }

  async buscarPorId(marcaId, citaId) {
    const [filas] = await pool.execute(
      `${SELECT_CITA_BASE} AND c.id = ? LIMIT 1`,
      [marcaId, citaId]
    );
    return filas[0] ?? null;
  }

  async listarPorMarca(marcaId, filtros = {}) {
    let sql = `${SELECT_CITA_BASE}`;
    const params = [marcaId];

    if (filtros.fecha) {
      sql += ' AND c.fecha = ?';
      params.push(filtros.fecha);
    }
    if (filtros.desde && filtros.hasta) {
      sql += ' AND c.fecha BETWEEN ? AND ?';
      params.push(filtros.desde, filtros.hasta);
    }
    if (filtros.estado) {
      sql += ' AND c.estado = ?';
      params.push(filtros.estado);
    }

    sql += ' ORDER BY c.fecha ASC, c.hora_inicio ASC';
    const [filas] = await pool.execute(sql, params);
    return filas;
  }

  async actualizar(conexion, marcaId, citaId, datos) {
    const campos = [];
    const params = [];

    if (datos.fecha !== undefined) {
      campos.push('fecha = ?');
      params.push(datos.fecha);
    }
    if (datos.horaInicio !== undefined) {
      campos.push('hora_inicio = ?');
      params.push(datos.horaInicio);
    }
    if (datos.horaFin !== undefined) {
      campos.push('hora_fin = ?');
      params.push(datos.horaFin);
    }
    if (datos.estado !== undefined) {
      campos.push('estado = ?');
      params.push(datos.estado);
    }
    if (datos.canceladaPor !== undefined) {
      if (datos.canceladaPor === null) {
        campos.push('cancelada_por = NULL');
      } else {
        campos.push('cancelada_por = ?');
        params.push(datos.canceladaPor);
      }
    }
    if (datos.notasInternas !== undefined) {
      campos.push('notas_internas = ?');
      params.push(datos.notasInternas);
    }

    if (datos.fecha !== undefined || datos.horaInicio !== undefined) {
      campos.push('whatsapp_recordatorio_enviado_at = NULL');
    }

    if (campos.length === 0) return false;

    params.push(citaId, marcaId);
    const [resultado] = await conexion.execute(
      `UPDATE citas SET ${campos.join(', ')} WHERE id = ? AND marca_id = ?`,
      params
    );
    return resultado.affectedRows > 0;
  }

  async listarPendientesRecordatorioWhatsapp() {
    const [filas] = await pool.execute(
      `SELECT c.id, c.marca_id, c.codigo_confirmacion, c.fecha, c.hora_inicio, c.hora_fin, c.estado,
              cl.nombre AS cliente_nombre, cl.telefono AS cliente_telefono,
              s.nombre AS servicio_nombre,
              m.nombre_comercial, m.slug AS marca_slug, m.direccion AS marca_direccion,
              cm.configuracion_json
       FROM citas c
       INNER JOIN clientes cl ON cl.id = c.cliente_id
       INNER JOIN servicios s ON s.id = c.servicio_id
       INNER JOIN marcas m ON m.id = c.marca_id AND m.activa = 1
       LEFT JOIN configuraciones_marca cm ON cm.marca_id = c.marca_id
       WHERE c.estado IN ('pendiente', 'confirmada')
         AND c.whatsapp_recordatorio_enviado_at IS NULL
         AND cl.telefono IS NOT NULL
         AND TRIM(cl.telefono) != ''
         AND c.fecha >= DATE_SUB(CURDATE(), INTERVAL 1 DAY)
         AND c.fecha <= DATE_ADD(CURDATE(), INTERVAL 4 DAY)
       ORDER BY c.fecha ASC, c.hora_inicio ASC`
    );
    return filas;
  }

  async marcarRecordatorioWhatsappEnviado(citaId) {
    const [resultado] = await pool.execute(
      `UPDATE citas
       SET whatsapp_recordatorio_enviado_at = NOW()
       WHERE id = ? AND whatsapp_recordatorio_enviado_at IS NULL`,
      [citaId]
    );
    return resultado.affectedRows > 0;
  }
}

export class ClienteRepositorio {
  async buscarPorTelefono(marcaId, telefono, conexion = null) {
    const db = conexion ?? pool;
    const [filas] = await db.execute(
      `SELECT * FROM clientes WHERE marca_id = ? AND telefono = ? AND activo = 1 LIMIT 1`,
      [marcaId, telefono]
    );
    return filas[0] ?? null;
  }

  async buscarPorTelefonoYCorreo(marcaId, telefono, correo) {
    const correoNorm = (correo ?? '').trim().toLowerCase();
    const [filas] = await pool.execute(
      `SELECT * FROM clientes
       WHERE marca_id = ? AND telefono = ? AND activo = 1
         AND LOWER(TRIM(COALESCE(correo, ''))) = ?
       LIMIT 1`,
      [marcaId, telefono, correoNorm]
    );
    return filas[0] ?? null;
  }

  async buscarPorId(marcaId, clienteId) {
    const [filas] = await pool.execute(
      `SELECT * FROM clientes WHERE id = ? AND marca_id = ? AND activo = 1 LIMIT 1`,
      [clienteId, marcaId]
    );
    return filas[0] ?? null;
  }

  async listarPorMarca(marcaId, busqueda = '') {
    let sql = `SELECT id, marca_id, nombre, telefono, correo, notas, created_at,
                      (SELECT COUNT(*) FROM citas c
                        WHERE c.cliente_id = clientes.id
                          AND c.marca_id = clientes.marca_id
                          AND c.estado = 'cancelada'
                          AND c.cancelada_por = 'inasistencia') AS inasistencias
               FROM clientes WHERE marca_id = ? AND activo = 1`;
    const params = [marcaId];

    if (busqueda) {
      sql += ' AND (nombre LIKE ? OR telefono LIKE ?)';
      const like = `%${busqueda}%`;
      params.push(like, like);
    }

    sql += ' ORDER BY nombre ASC';
    const [filas] = await pool.execute(sql, params);
    return filas;
  }

  async crear(conexion, { marcaId, nombre, telefono, correo, notas }) {
    const db = conexion ?? pool;
    const [resultado] = await db.execute(
      `INSERT INTO clientes (marca_id, nombre, telefono, correo, notas, activo)
       VALUES (?, ?, ?, ?, ?, 1)`,
      [marcaId, nombre, telefono, correo || null, notas || null]
    );
    return resultado.insertId;
  }

  async actualizarTelefono(marcaId, clienteId, telefono) {
    const [resultado] = await pool.execute(
      `UPDATE clientes SET telefono = ? WHERE id = ? AND marca_id = ? AND activo = 1`,
      [telefono, clienteId, marcaId]
    );
    return resultado.affectedRows > 0;
  }

  async actualizarDatos(conexion, clienteId, { nombre, correo }) {
    await conexion.execute(
      `UPDATE clientes SET nombre = ?, correo = COALESCE(?, correo) WHERE id = ?`,
      [nombre, correo || null, clienteId]
    );
  }

  async actualizarAdmin(marcaId, clienteId, { nombre, telefono, correo, notas }) {
    const [resultado] = await pool.execute(
      `UPDATE clientes
       SET nombre = ?, telefono = ?, correo = ?, notas = ?
       WHERE id = ? AND marca_id = ? AND activo = 1`,
      [nombre, telefono, correo || null, notas || null, clienteId, marcaId]
    );
    return resultado.affectedRows > 0;
  }

  async desactivar(marcaId, clienteId) {
    const [resultado] = await pool.execute(
      `UPDATE clientes SET activo = 0 WHERE id = ? AND marca_id = ? AND activo = 1`,
      [clienteId, marcaId]
    );
    return resultado.affectedRows > 0;
  }

  async contarCitas(marcaId, clienteId) {
    const [filas] = await pool.execute(
      `SELECT COUNT(*) AS total FROM citas WHERE marca_id = ? AND cliente_id = ?`,
      [marcaId, clienteId]
    );
    return Number(filas[0]?.total ?? 0);
  }
}
