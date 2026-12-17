-- Abono obligatorio opcional por marca (config en configuracion_json)
-- y comprobante de transferencia en la cita.

ALTER TABLE citas
  ADD COLUMN comprobante_abono_ruta VARCHAR(500) NULL AFTER notas_internas,
  ADD COLUMN abono_monto DECIMAL(12, 2) NULL AFTER comprobante_abono_ruta;
