-- ============================================================
-- 004 - Sprint 5 (variante TiDB)
-- TiDB no admite referenciar en AFTER una columna agregada en el
-- mismo ALTER, por lo que cada cambio va en su propio statement.
-- ============================================================

ALTER TABLE notificacion
  MODIFY COLUMN canal VARCHAR(20) NOT NULL DEFAULT 'correo';

ALTER TABLE notificacion
  ADD COLUMN usuario_id INT NULL AFTER pedido_id;

ALTER TABLE notificacion
  ADD COLUMN mensaje VARCHAR(255) NULL AFTER tipo;

ALTER TABLE notificacion
  ADD COLUMN intentos INT NOT NULL DEFAULT 0 AFTER estado_envio;

ALTER TABLE notificacion
  ADD COLUMN leida TINYINT(1) NOT NULL DEFAULT 0 AFTER intentos;

ALTER TABLE notificacion
  ADD CONSTRAINT fk_notificacion_usuario
    FOREIGN KEY (usuario_id) REFERENCES usuario (id) ON DELETE CASCADE;

ALTER TABLE notificacion
  ADD UNIQUE KEY uq_notificacion_pedido_tipo (pedido_id, tipo);

ALTER TABLE notificacion
  ADD KEY idx_notificacion_usuario (usuario_id);
