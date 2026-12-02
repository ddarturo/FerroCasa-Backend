-- Secuencias PostgreSQL para Órdenes de Compra y Lotes de Entrada
CREATE SEQUENCE IF NOT EXISTS ferrocasa_orc_numero_seq START WITH 101 INCREMENT BY 1;
CREATE SEQUENCE IF NOT EXISTS ferrocasa_lote_numero_seq START WITH 1 INCREMENT BY 1;

SELECT setval(
  'ferrocasa_orc_numero_seq',
  GREATEST(100, COALESCE((SELECT MAX(orc_numero)::bigint FROM orden_compra), 100)),
  true
);

SELECT setval(
  'ferrocasa_lote_numero_seq',
  GREATEST(1, COALESCE((SELECT MAX(lot_numero)::bigint FROM lote_entrada), 0)),
  true
);
