-- Secuencias PostgreSQL seguras para concurrencia en FACTURA y KARDEX
CREATE SEQUENCE IF NOT EXISTS ferrocasa_fac_numero_seq START WITH 1002 INCREMENT BY 1;
CREATE SEQUENCE IF NOT EXISTS ferrocasa_krd_numero_seq START WITH 1 INCREMENT BY 1;

SELECT setval(
  'ferrocasa_fac_numero_seq',
  GREATEST(1001, COALESCE((SELECT MAX(fac_numero)::bigint FROM factura), 1001)),
  true
);

SELECT setval(
  'ferrocasa_krd_numero_seq',
  GREATEST(1, COALESCE((SELECT MAX(krd_numero)::bigint FROM kardex), 0)),
  true
);
