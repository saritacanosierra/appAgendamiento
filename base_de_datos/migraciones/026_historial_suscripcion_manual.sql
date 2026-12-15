-- Historial: distinguir pago vs renovación manual (días y costo).

ALTER TABLE historial_suscripciones_marca
  MODIFY COLUMN accion ENUM('activacion', 'renovacion', 'cortesia') NOT NULL;

ALTER TABLE historial_suscripciones_marca
  ADD COLUMN origen ENUM('pago', 'manual') NOT NULL DEFAULT 'pago' AFTER accion,
  ADD COLUMN dias_otorgados INT UNSIGNED NULL AFTER origen;
