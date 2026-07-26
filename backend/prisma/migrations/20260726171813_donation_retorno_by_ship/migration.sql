-- Migra Donation y Retorno de estar asociados a User (userId) a estar
-- asociados a Ship (shipId): cada cuenta/barco declarada por un jugador dona
-- y recibe retornos de forma independiente, igual que ya se hizo con
-- DesignWinner/DesignQueueEntry en la migración 20260726062701.
--
-- Backfill: para cada fila existente, se asigna el barco más antiguo
-- declarado por ese usuario (createdAt asc). Si el usuario no tiene ningún
-- barco declarado (caso borde), la fila se elimina en vez de dejarla con un
-- shipId inválido.

-- Donation --------------------------------------------------------------

ALTER TABLE "Donation" ADD COLUMN "shipId" TEXT;

UPDATE "Donation" d
SET "shipId" = (
  SELECT s.id FROM "Ship" s
  WHERE s."userId" = d."userId"
  ORDER BY s."createdAt" ASC
  LIMIT 1
);

DELETE FROM "Donation" WHERE "shipId" IS NULL;

ALTER TABLE "Donation" ALTER COLUMN "shipId" SET NOT NULL;

ALTER TABLE "Donation" DROP CONSTRAINT "Donation_userId_fkey";
ALTER TABLE "Donation" DROP COLUMN "userId";

ALTER TABLE "Donation" ADD CONSTRAINT "Donation_shipId_fkey"
  FOREIGN KEY ("shipId") REFERENCES "Ship"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Retorno --------------------------------------------------------------

ALTER TABLE "Retorno" ADD COLUMN "shipId" TEXT;

UPDATE "Retorno" r
SET "shipId" = (
  SELECT s.id FROM "Ship" s
  WHERE s."userId" = r."userId"
  ORDER BY s."createdAt" ASC
  LIMIT 1
);

DELETE FROM "Retorno" WHERE "shipId" IS NULL;

ALTER TABLE "Retorno" ALTER COLUMN "shipId" SET NOT NULL;

ALTER TABLE "Retorno" DROP CONSTRAINT "Retorno_userId_fkey";
ALTER TABLE "Retorno" DROP COLUMN "userId";

ALTER TABLE "Retorno" ADD CONSTRAINT "Retorno_shipId_fkey"
  FOREIGN KEY ("shipId") REFERENCES "Ship"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
