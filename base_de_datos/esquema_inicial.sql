-- Esquema inicial — Plataforma SaaS multi-marca para spas de unas
-- Base de datos: spa_unas
-- Motor: MySQL/MariaDB (XAMPP)

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

CREATE DATABASE IF NOT EXISTS spa_unas
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE spa_unas;

-- ---------------------------------------------------------------------------
-- Marcas (tenants)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS marcas (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nombre_comercial VARCHAR(150) NOT NULL,
  slug VARCHAR(100) NOT NULL,
  color_principal CHAR(7) NOT NULL DEFAULT '#FF93AD',
  color_secundario CHAR(7) NOT NULL DEFAULT '#E8DCC8',
  logo_ruta VARCHAR(255) NULL,
  descripcion TEXT NULL,
  telefono VARCHAR(20) NULL,
  whatsapp VARCHAR(20) NULL,
  direccion VARCHAR(255) NULL,
  ciudad VARCHAR(100) NULL,
  horarios_json JSON NULL COMMENT 'Horarios de atencion por dia',
  activa TINYINT(1) NOT NULL DEFAULT 1,
  plan_habilitado TINYINT(1) NOT NULL DEFAULT 1,
  plan_tipo ENUM('mensual', 'trimestral', 'semestral', 'anual') NULL,
  plan_inicio_en DATE NULL,
  plan_vence_en DATE NULL,
  plan_monto DECIMAL(10,2) NULL,
  plan_ultima_facturacion_en DATE NULL,
  plan_aviso_7_en DATE NULL,
  plan_aviso_3_en DATE NULL,
  plan_aviso_1_en DATE NULL,
  plan_aviso_vencido_en DATE NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_marcas_slug (slug),
  KEY idx_marcas_activa (activa),
  KEY idx_marcas_plan_vence (plan_vence_en)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- Configuracion visual extendida por marca
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS configuraciones_marca (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  marca_id INT UNSIGNED NOT NULL,
  color_fondo CHAR(7) NOT NULL DEFAULT '#FFFFFF',
  color_texto CHAR(7) NOT NULL DEFAULT '#1A1A1A',
  tipografia VARCHAR(100) NULL DEFAULT 'system-ui',
  configuracion_json JSON NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_configuraciones_marca (marca_id),
  CONSTRAINT fk_configuraciones_marca FOREIGN KEY (marca_id) REFERENCES marcas(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- Usuarios administradores (uno o mas por marca)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS usuarios (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  marca_id INT UNSIGNED NULL,
  nombre VARCHAR(120) NOT NULL,
  correo VARCHAR(150) NOT NULL,
  contrasena_hash VARCHAR(255) NOT NULL,
  rol ENUM('superadmin', 'admin', 'staff') NOT NULL DEFAULT 'admin',
  activo TINYINT(1) NOT NULL DEFAULT 1,
  ultimo_acceso_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_usuarios_correo (correo),
  KEY idx_usuarios_marca_id (marca_id),
  KEY idx_usuarios_activo (activo),
  CONSTRAINT fk_usuarios_marca FOREIGN KEY (marca_id) REFERENCES marcas(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- Estilistas publicas (equipo de la marca, sin cuenta de acceso)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS estilistas (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  marca_id INT UNSIGNED NOT NULL,
  nombre VARCHAR(120) NOT NULL,
  foto_ruta VARCHAR(255) NULL,
  habilidades VARCHAR(280) NULL,
  descripcion VARCHAR(280) NULL,
  activo TINYINT(1) NOT NULL DEFAULT 1,
  orden_visualizacion SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_estilistas_marca (marca_id, activo),
  CONSTRAINT fk_estilistas_marca FOREIGN KEY (marca_id) REFERENCES marcas(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- Clientes (aislados por marca)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS clientes (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  marca_id INT UNSIGNED NOT NULL,
  nombre VARCHAR(120) NOT NULL,
  telefono VARCHAR(20) NOT NULL,
  correo VARCHAR(150) NULL,
  fecha_nacimiento DATE NULL,
  notas TEXT NULL,
  activo TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_clientes_marca_id (marca_id),
  KEY idx_clientes_telefono (marca_id, telefono),
  KEY idx_clientes_nombre (marca_id, nombre),
  CONSTRAINT fk_clientes_marca FOREIGN KEY (marca_id) REFERENCES marcas(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- Servicios ofrecidos por marca
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS servicios (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  marca_id INT UNSIGNED NOT NULL,
  nombre VARCHAR(150) NOT NULL,
  descripcion TEXT NULL,
  imagen_ruta VARCHAR(500) NULL,
  duracion_minutos SMALLINT UNSIGNED NOT NULL DEFAULT 60,
  precio DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  activo TINYINT(1) NOT NULL DEFAULT 1,
  tipo ENUM('marca', 'adicional') NOT NULL DEFAULT 'marca',
  orden_visualizacion SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_servicios_marca_id (marca_id),
  KEY idx_servicios_activo (marca_id, activo),
  KEY idx_servicios_tipo (marca_id, tipo, activo),
  CONSTRAINT fk_servicios_marca FOREIGN KEY (marca_id) REFERENCES marcas(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- Citas / reservas
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS citas (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  marca_id INT UNSIGNED NOT NULL,
  cliente_id INT UNSIGNED NOT NULL,
  servicio_id INT UNSIGNED NOT NULL,
  estilista_id INT UNSIGNED NULL,
  codigo_confirmacion VARCHAR(32) NOT NULL,
  fecha DATE NOT NULL,
  hora_inicio TIME NOT NULL,
  hora_fin TIME NOT NULL,
  estado ENUM('pendiente', 'confirmada', 'cancelada', 'completada') NOT NULL DEFAULT 'pendiente',
  cancelada_por ENUM('admin', 'cliente', 'inasistencia') NULL DEFAULT NULL,
  notas_internas TEXT NULL,
  comprobante_abono_ruta VARCHAR(500) NULL,
  abono_monto DECIMAL(12, 2) NULL,
  precio_base DECIMAL(10, 2) NULL,
  precio_adicional DECIMAL(10, 2) NOT NULL DEFAULT 0,
  precio_final DECIMAL(10, 2) NULL,
  duracion_real_minutos INT UNSIGNED NULL,
  extras_json JSON NULL,
  confirmada_prestacion TINYINT(1) NOT NULL DEFAULT 0,
  cerrada_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  whatsapp_recordatorio_enviado_at TIMESTAMP NULL DEFAULT NULL,
  UNIQUE KEY uq_citas_codigo (codigo_confirmacion),
  KEY idx_citas_marca_id (marca_id),
  KEY idx_citas_fecha (marca_id, fecha),
  KEY idx_citas_estado (marca_id, estado),
  KEY idx_citas_horario (marca_id, fecha, hora_inicio, hora_fin),
  KEY idx_citas_estilista_horario (marca_id, estilista_id, fecha, hora_inicio, hora_fin),
  CONSTRAINT fk_citas_marca FOREIGN KEY (marca_id) REFERENCES marcas(id) ON DELETE CASCADE,
  CONSTRAINT fk_citas_cliente FOREIGN KEY (cliente_id) REFERENCES clientes(id) ON DELETE RESTRICT,
  CONSTRAINT fk_citas_servicio FOREIGN KEY (servicio_id) REFERENCES servicios(id) ON DELETE RESTRICT,
  CONSTRAINT fk_citas_estilista FOREIGN KEY (estilista_id) REFERENCES estilistas(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Candados por marca/día/estilista (serializa reservas concurrentes).
CREATE TABLE IF NOT EXISTS agenda_candados (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  marca_id INT UNSIGNED NOT NULL,
  fecha DATE NOT NULL,
  estilista_clave INT NOT NULL DEFAULT 0 COMMENT '0 = sin estilista',
  creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_agenda_candado (marca_id, fecha, estilista_clave),
  KEY idx_agenda_candados_marca_fecha (marca_id, fecha),
  CONSTRAINT fk_agenda_candados_marca FOREIGN KEY (marca_id) REFERENCES marcas(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Premio por puntos de la clienta. El total de servicios no se guarda aquí.
CREATE TABLE IF NOT EXISTS premios_puntos (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  marca_id INT UNSIGNED NOT NULL,
  cliente_id INT UNSIGNED NOT NULL,
  cita_id INT UNSIGNED NULL,
  puntos_usados INT UNSIGNED NOT NULL,
  porcentaje TINYINT UNSIGNED NOT NULL,
  estado ENUM('pendiente', 'entregado') NOT NULL DEFAULT 'pendiente',
  pendiente_cliente INT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  entregado_en TIMESTAMP NULL DEFAULT NULL,
  UNIQUE KEY uq_premio_pendiente_cliente (pendiente_cliente),
  KEY idx_premios_marca_cliente (marca_id, cliente_id, estado),
  KEY idx_premios_cita (cita_id),
  CONSTRAINT fk_premios_puntos_marca FOREIGN KEY (marca_id) REFERENCES marcas(id) ON DELETE CASCADE,
  CONSTRAINT fk_premios_puntos_cliente FOREIGN KEY (cliente_id) REFERENCES clientes(id) ON DELETE CASCADE,
  CONSTRAINT fk_premios_puntos_cita FOREIGN KEY (cita_id) REFERENCES citas(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- Blog / publicaciones
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS publicaciones_blog (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  marca_id INT UNSIGNED NOT NULL,
  titulo VARCHAR(200) NOT NULL,
  slug VARCHAR(200) NOT NULL,
  imagen_destacada VARCHAR(255) NULL,
  extracto TEXT NULL,
  contenido LONGTEXT NOT NULL,
  categoria VARCHAR(100) NULL,
  estado ENUM('borrador', 'publicado') NOT NULL DEFAULT 'borrador',
  fecha_publicacion DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_publicaciones_slug_marca (marca_id, slug),
  KEY idx_publicaciones_marca_id (marca_id),
  KEY idx_publicaciones_estado (marca_id, estado),
  CONSTRAINT fk_publicaciones_marca FOREIGN KEY (marca_id) REFERENCES marcas(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Publicidad pagada de la plataforma (no pertenece a una marca)
CREATE TABLE IF NOT EXISTS publicidad_blog (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  anunciante VARCHAR(150) NOT NULL,
  titulo VARCHAR(180) NOT NULL,
  tipo ENUM('imagen', 'enlace') NOT NULL DEFAULT 'enlace',
  texto VARCHAR(280) NULL,
  imagen_ruta VARCHAR(255) NULL,
  enlace_url VARCHAR(500) NULL,
  activa TINYINT(1) NOT NULL DEFAULT 1,
  en_inicio TINYINT(1) NOT NULL DEFAULT 0,
  orden_visualizacion SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_publicidad_activa (activa, orden_visualizacion)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS publicidad_blog_publicacion (
  publicidad_id INT UNSIGNED NOT NULL,
  publicacion_id INT UNSIGNED NOT NULL,
  PRIMARY KEY (publicidad_id, publicacion_id),
  KEY idx_publicidad_publicacion (publicacion_id),
  CONSTRAINT fk_publicidad_campana FOREIGN KEY (publicidad_id) REFERENCES publicidad_blog(id) ON DELETE CASCADE,
  CONSTRAINT fk_publicidad_publicacion FOREIGN KEY (publicacion_id) REFERENCES publicaciones_blog(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Blogs de quien administra la plataforma. No pertenecen a una marca.
CREATE TABLE IF NOT EXISTS publicaciones_blog_plataforma (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  titulo VARCHAR(200) NOT NULL,
  slug VARCHAR(200) NOT NULL,
  imagen_destacada VARCHAR(255) NULL,
  extracto TEXT NULL,
  contenido LONGTEXT NOT NULL,
  categoria VARCHAR(100) NULL,
  estado ENUM('borrador', 'publicado') NOT NULL DEFAULT 'borrador',
  fecha_publicacion DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_blog_plataforma_slug (slug),
  KEY idx_blog_plataforma_estado (estado, fecha_publicacion)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- Galeria de disenos
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS disenos_galeria (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  marca_id INT UNSIGNED NOT NULL,
  estilista_id INT UNSIGNED NULL,
  titulo VARCHAR(150) NOT NULL,
  imagen_ruta VARCHAR(255) NOT NULL,
  categoria VARCHAR(100) NULL COMMENT 'Tipo: manicura, pedicura, etc.',
  temporada VARCHAR(100) NULL COMMENT 'Estilo tematico: halloween, navidad, etc.',
  colores_relacionados VARCHAR(255) NULL COMMENT 'Colores separados por coma',
  activo TINYINT(1) NOT NULL DEFAULT 1,
  orden_visualizacion SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  en_tendencia TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_disenos_marca_id (marca_id),
  KEY idx_disenos_activo (marca_id, activo),
  KEY idx_disenos_orden (marca_id, orden_visualizacion),
  KEY idx_disenos_estilista (marca_id, estilista_id, activo),
  CONSTRAINT fk_disenos_marca FOREIGN KEY (marca_id) REFERENCES marcas(id) ON DELETE CASCADE,
  CONSTRAINT fk_disenos_estilista FOREIGN KEY (estilista_id) REFERENCES estilistas(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Catalogo configurable de categorias y temporadas (galeria)
CREATE TABLE IF NOT EXISTS galeria_catalogo (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  marca_id INT UNSIGNED NOT NULL,
  tipo ENUM('categoria', 'temporada') NOT NULL,
  etiqueta VARCHAR(100) NOT NULL,
  valor VARCHAR(100) NOT NULL,
  activo TINYINT(1) NOT NULL DEFAULT 1,
  orden_visualizacion SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_galeria_catalogo_marca_tipo_valor (marca_id, tipo, valor),
  KEY idx_galeria_catalogo_lista (marca_id, tipo, activo, orden_visualizacion),
  CONSTRAINT fk_galeria_catalogo_marca FOREIGN KEY (marca_id) REFERENCES marcas(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- Notificaciones internas
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS notificaciones (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  marca_id INT UNSIGNED NOT NULL,
  tipo VARCHAR(50) NOT NULL,
  titulo VARCHAR(200) NOT NULL,
  mensaje TEXT NOT NULL,
  leida TINYINT(1) NOT NULL DEFAULT 0,
  referencia_tipo VARCHAR(50) NULL,
  referencia_id INT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_notificaciones_marca_id (marca_id),
  KEY idx_notificaciones_leida (marca_id, leida),
  CONSTRAINT fk_notificaciones_marca FOREIGN KEY (marca_id) REFERENCES marcas(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- Tokens de sesion para autenticacion
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS tokens_sesion (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  usuario_id INT UNSIGNED NOT NULL,
  marca_id INT UNSIGNED NULL,
  token_hash CHAR(64) NOT NULL,
  expira_en DATETIME NOT NULL,
  revocado TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_tokens_hash (token_hash),
  KEY idx_tokens_usuario (usuario_id),
  KEY idx_tokens_marca_id (marca_id),
  KEY idx_tokens_expira (expira_en),
  CONSTRAINT fk_tokens_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE,
  CONSTRAINT fk_tokens_marca FOREIGN KEY (marca_id) REFERENCES marcas(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- Configuracion global plataforma (Google OAuth app, etc.)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS configuracion_plataforma (
  clave VARCHAR(80) NOT NULL PRIMARY KEY,
  valor TEXT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- Solicitudes de reagendamiento
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS solicitudes_reagendamiento (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  marca_id INT UNSIGNED NOT NULL,
  cita_id INT UNSIGNED NOT NULL,
  fecha_actual DATE NOT NULL,
  hora_actual TIME NOT NULL,
  fecha_solicitada DATE NOT NULL,
  hora_inicio_solicitada TIME NOT NULL,
  hora_fin_solicitada TIME NOT NULL,
  motivo TEXT NULL,
  estado ENUM('pendiente', 'aprobada', 'rechazada') NOT NULL DEFAULT 'pendiente',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_solicitudes_marca_estado (marca_id, estado),
  KEY idx_solicitudes_cita (cita_id),
  CONSTRAINT fk_solicitudes_marca FOREIGN KEY (marca_id) REFERENCES marcas (id) ON DELETE CASCADE,
  CONSTRAINT fk_solicitudes_cita FOREIGN KEY (cita_id) REFERENCES citas (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- Carrusel del inicio (app clientes)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS carrusel_inicio (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  marca_id INT UNSIGNED NOT NULL,
  titulo VARCHAR(200) NOT NULL,
  subtitulo VARCHAR(300) NULL,
  imagen_ruta VARCHAR(500) NOT NULL,
  enlace_url VARCHAR(500) NULL,
  activo TINYINT(1) NOT NULL DEFAULT 1,
  orden_visualizacion INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_carrusel_marca (marca_id, activo, orden_visualizacion),
  CONSTRAINT fk_carrusel_marca FOREIGN KEY (marca_id) REFERENCES marcas(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- Favoritos de clientes
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS cliente_favoritos (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  marca_id INT UNSIGNED NOT NULL,
  cliente_id INT UNSIGNED NOT NULL,
  tipo ENUM('servicio', 'diseno_galeria') NOT NULL,
  referencia_id INT UNSIGNED NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_cliente_favorito (cliente_id, tipo, referencia_id),
  KEY idx_favoritos_marca_cliente (marca_id, cliente_id),
  CONSTRAINT fk_favoritos_marca FOREIGN KEY (marca_id) REFERENCES marcas(id) ON DELETE CASCADE,
  CONSTRAINT fk_favoritos_cliente FOREIGN KEY (cliente_id) REFERENCES clientes(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- Disenos de galeria elegidos por cita
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS cita_disenos_galeria (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  marca_id INT UNSIGNED NOT NULL,
  cita_id INT UNSIGNED NOT NULL,
  diseno_id INT UNSIGNED NOT NULL,
  telefono VARCHAR(20) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_cita_diseno (cita_id, diseno_id),
  KEY idx_cita_disenos_marca_cita (marca_id, cita_id),
  KEY idx_cita_disenos_telefono (marca_id, telefono),
  CONSTRAINT fk_cita_disenos_marca FOREIGN KEY (marca_id) REFERENCES marcas(id) ON DELETE CASCADE,
  CONSTRAINT fk_cita_disenos_cita FOREIGN KEY (cita_id) REFERENCES citas(id) ON DELETE CASCADE,
  CONSTRAINT fk_cita_disenos_diseno FOREIGN KEY (diseno_id) REFERENCES disenos_galeria(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- Historial de suscripciones por marca
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS historial_suscripciones_marca (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  marca_id INT UNSIGNED NOT NULL,
  plan_tipo ENUM('mensual', 'trimestral', 'semestral', 'anual') NOT NULL,
  monto DECIMAL(10,2) NULL,
  inicio_en DATE NOT NULL,
  vence_en DATE NOT NULL,
  accion ENUM('activacion', 'renovacion', 'cortesia') NOT NULL,
  origen ENUM('pago', 'manual') NOT NULL DEFAULT 'pago',
  dias_otorgados INT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_historial_suscripcion_marca (marca_id, created_at),
  CONSTRAINT fk_historial_suscripcion_marca FOREIGN KEY (marca_id) REFERENCES marcas(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------------
-- Control de migraciones (npm run migrar:all)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS schema_migraciones (
  id VARCHAR(80) NOT NULL PRIMARY KEY,
  nombre VARCHAR(200) NOT NULL,
  aplicada_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;
