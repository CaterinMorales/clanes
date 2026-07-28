-- CreateEnum
CREATE TYPE "SorteoTipo" AS ENUM ('AZAR', 'TICKETS', 'RANKING');

-- CreateEnum
CREATE TYPE "SorteoEstado" AS ENUM ('BORRADOR', 'PUBLICADO', 'EN_CURSO', 'FINALIZADO');

-- CreateEnum
CREATE TYPE "TicketCriterio" AS ENUM ('DONACION_ORO', 'DONACION_PERLAS', 'ASISTENCIA_GUERRA');

-- CreateEnum
CREATE TYPE "RankingCriterio" AS ENUM ('CANTIDAD_DONACIONES_ORO', 'CANTIDAD_DONACIONES_PERLAS', 'CANTIDAD_GUERRAS');

-- CreateEnum
CREATE TYPE "GanadorEstado" AS ENUM ('VALIDO', 'ANULADO');

-- CreateTable
CREATE TABLE "Sorteo" (
    "id" TEXT NOT NULL,
    "titulo" TEXT NOT NULL,
    "descripcion" TEXT NOT NULL,
    "imagenUrl" TEXT,
    "tipo" "SorteoTipo" NOT NULL,
    "estado" "SorteoEstado" NOT NULL DEFAULT 'BORRADOR',
    "fechaInicio" TIMESTAMP(3) NOT NULL,
    "incluirTodosLosBarcos" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Sorteo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SorteoParticipante" (
    "id" TEXT NOT NULL,
    "sorteoId" TEXT NOT NULL,
    "shipId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SorteoParticipante_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SorteoPremio" (
    "id" TEXT NOT NULL,
    "sorteoId" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "descripcion" TEXT,
    "imagenUrl" TEXT,
    "orden" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SorteoPremio_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SorteoReglaTicket" (
    "id" TEXT NOT NULL,
    "sorteoId" TEXT NOT NULL,
    "criterio" "TicketCriterio" NOT NULL,
    "montoPorTicket" DECIMAL(12,2) NOT NULL,
    "fechaDesde" TIMESTAMP(3) NOT NULL,
    "fechaHasta" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SorteoReglaTicket_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SorteoCriterioRanking" (
    "id" TEXT NOT NULL,
    "sorteoId" TEXT NOT NULL,
    "criterio" "RankingCriterio" NOT NULL,
    "fechaDesde" TIMESTAMP(3) NOT NULL,
    "fechaHasta" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SorteoCriterioRanking_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SorteoGanador" (
    "id" TEXT NOT NULL,
    "sorteoId" TEXT NOT NULL,
    "premioId" TEXT NOT NULL,
    "shipId" TEXT NOT NULL,
    "fecha" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "estado" "GanadorEstado" NOT NULL DEFAULT 'VALIDO',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SorteoGanador_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "SorteoParticipante_sorteoId_shipId_key" ON "SorteoParticipante"("sorteoId", "shipId");

-- AddForeignKey
ALTER TABLE "SorteoParticipante" ADD CONSTRAINT "SorteoParticipante_sorteoId_fkey" FOREIGN KEY ("sorteoId") REFERENCES "Sorteo"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SorteoParticipante" ADD CONSTRAINT "SorteoParticipante_shipId_fkey" FOREIGN KEY ("shipId") REFERENCES "Ship"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SorteoPremio" ADD CONSTRAINT "SorteoPremio_sorteoId_fkey" FOREIGN KEY ("sorteoId") REFERENCES "Sorteo"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SorteoReglaTicket" ADD CONSTRAINT "SorteoReglaTicket_sorteoId_fkey" FOREIGN KEY ("sorteoId") REFERENCES "Sorteo"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SorteoCriterioRanking" ADD CONSTRAINT "SorteoCriterioRanking_sorteoId_fkey" FOREIGN KEY ("sorteoId") REFERENCES "Sorteo"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SorteoGanador" ADD CONSTRAINT "SorteoGanador_sorteoId_fkey" FOREIGN KEY ("sorteoId") REFERENCES "Sorteo"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SorteoGanador" ADD CONSTRAINT "SorteoGanador_premioId_fkey" FOREIGN KEY ("premioId") REFERENCES "SorteoPremio"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SorteoGanador" ADD CONSTRAINT "SorteoGanador_shipId_fkey" FOREIGN KEY ("shipId") REFERENCES "Ship"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
