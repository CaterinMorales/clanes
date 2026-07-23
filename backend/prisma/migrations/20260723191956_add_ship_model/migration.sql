-- CreateTable
CREATE TABLE "Ship" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "idCuenta" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "nivelMapa" INTEGER NOT NULL DEFAULT 0,
    "fullCanones" BOOLEAN NOT NULL DEFAULT false,
    "fullMastiles" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Ship_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Ship_idCuenta_key" ON "Ship"("idCuenta");

-- AddForeignKey
ALTER TABLE "Ship" ADD CONSTRAINT "Ship_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
