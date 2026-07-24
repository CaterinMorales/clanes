-- CreateTable
CREATE TABLE "Enemy" (
    "id" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "idJugador" TEXT NOT NULL,
    "clan" TEXT NOT NULL,
    "notas" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Enemy_pkey" PRIMARY KEY ("id")
);
