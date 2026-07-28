-- AlterTable
ALTER TABLE "User" ADD COLUMN     "onboardingVisto" BOOLEAN NOT NULL DEFAULT false;

-- Backfill: los usuarios ya aprobados antes de esta migración no deben ver
-- el onboarding retroactivamente; el recorrido es solo para aprobaciones
-- nuevas de acá en adelante.
UPDATE "User" SET "onboardingVisto" = true WHERE "estado" = 'APROBADO';
