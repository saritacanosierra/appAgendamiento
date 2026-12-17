-- Inasistencia: la clienta no fue y no aviso a tiempo
ALTER TABLE citas
  MODIFY COLUMN cancelada_por ENUM('admin', 'cliente', 'inasistencia') NULL DEFAULT NULL;
