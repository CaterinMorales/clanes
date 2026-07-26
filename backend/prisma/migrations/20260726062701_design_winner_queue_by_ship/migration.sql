-- Migra DesignWinner y DesignQueueEntry de estar asociados a User (userId) a
-- estar asociados a Ship (shipId): cada cuenta/barco declarada por un
-- jugador ahora es una oportunidad independiente de ganar un diseño.
--
-- Backfill: para cada fila existente, se asigna el barco más antiguo
-- declarado por ese usuario (createdAt asc). Si el usuario no tiene ningún
-- barco declarado (caso borde), la fila se elimina en vez de dejarla con un
-- shipId inválido.

-- DesignWinner --------------------------------------------------------------

ALTER TABLE "DesignWinner" ADD COLUMN "shipId" TEXT;

UPDATE "DesignWinner" dw
SET "shipId" = (
  SELECT s.id FROM "Ship" s
  WHERE s."userId" = dw."userId"
  ORDER BY s."createdAt" ASC
  LIMIT 1
);

DELETE FROM "DesignWinner" WHERE "shipId" IS NULL;

ALTER TABLE "DesignWinner" ALTER COLUMN "shipId" SET NOT NULL;

ALTER TABLE "DesignWinner" DROP CONSTRAINT "DesignWinner_userId_fkey";
DROP INDEX "DesignWinner_designId_userId_key";
ALTER TABLE "DesignWinner" DROP COLUMN "userId";

ALTER TABLE "DesignWinner" ADD CONSTRAINT "DesignWinner_shipId_fkey"
  FOREIGN KEY ("shipId") REFERENCES "Ship"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
CREATE UNIQUE INDEX "DesignWinner_designId_shipId_key" ON "DesignWinner"("designId", "shipId");

-- DesignQueueEntry ------------------------------------------------------------

ALTER TABLE "DesignQueueEntry" ADD COLUMN "shipId" TEXT;

UPDATE "DesignQueueEntry" dqe
SET "shipId" = (
  SELECT s.id FROM "Ship" s
  WHERE s."userId" = dqe."userId"
  ORDER BY s."createdAt" ASC
  LIMIT 1
);

DELETE FROM "DesignQueueEntry" WHERE "shipId" IS NULL;

ALTER TABLE "DesignQueueEntry" ALTER COLUMN "shipId" SET NOT NULL;

ALTER TABLE "DesignQueueEntry" DROP CONSTRAINT "DesignQueueEntry_userId_fkey";
DROP INDEX "DesignQueueEntry_designId_userId_key";
ALTER TABLE "DesignQueueEntry" DROP COLUMN "userId";

ALTER TABLE "DesignQueueEntry" ADD CONSTRAINT "DesignQueueEntry_shipId_fkey"
  FOREIGN KEY ("shipId") REFERENCES "Ship"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
CREATE UNIQUE INDEX "DesignQueueEntry_designId_shipId_key" ON "DesignQueueEntry"("designId", "shipId");
