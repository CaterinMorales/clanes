-- CreateEnum
CREATE TYPE "DesignWinClaimStatus" AS ENUM ('PENDIENTE', 'APROBADA', 'RECHAZADA');

-- CreateTable
CREATE TABLE "DesignWinClaim" (
    "id" TEXT NOT NULL,
    "designId" TEXT NOT NULL,
    "shipId" TEXT NOT NULL,
    "estado" "DesignWinClaimStatus" NOT NULL DEFAULT 'PENDIENTE',
    "motivoRechazo" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DesignWinClaim_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "DesignWinClaim" ADD CONSTRAINT "DesignWinClaim_designId_fkey" FOREIGN KEY ("designId") REFERENCES "Design"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DesignWinClaim" ADD CONSTRAINT "DesignWinClaim_shipId_fkey" FOREIGN KEY ("shipId") REFERENCES "Ship"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
