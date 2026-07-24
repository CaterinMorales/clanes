-- CreateEnum
CREATE TYPE "NivelCondicion" AS ENUM ('IGUAL', 'MAYOR_IGUAL', 'MENOR_IGUAL');

-- CreateTable
CREATE TABLE "DonationRule" (
    "id" TEXT NOT NULL,
    "monto" DECIMAL(12,2) NOT NULL,
    "moneda" TEXT NOT NULL,
    "motivo" TEXT NOT NULL,
    "condicion" "NivelCondicion" NOT NULL,
    "nivel" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DonationRule_pkey" PRIMARY KEY ("id")
);
