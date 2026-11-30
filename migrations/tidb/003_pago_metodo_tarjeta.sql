-- ============================================================
-- 003 - Variante TiDB
-- Requiere: SET GLOBAL tidb_enable_check_constraint=ON si es necesario.
-- En TiDB la sintaxis para eliminar constraint es DROP CONSTRAINT.
-- ============================================================

ALTER TABLE pago DROP CONSTRAINT chk_pago_metodo;

ALTER TABLE pago
  ADD CONSTRAINT chk_pago_metodo
  CHECK (metodo IN ('online', 'efectivo', 'tarjeta'));
