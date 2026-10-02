/*
  Warnings:

  - You are about to alter the column `dni` on the `Jornalero` table. The data in that column could be lost. The data in that column will be cast from `VarChar(15)` to `Char(8)`.
  - You are about to alter the column `passwordHash` on the `Usuario` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(255)`.
  - A unique constraint covering the columns `[empresaId,nombre]` on the table `Cuadrilla` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[empresaId,dni]` on the table `Jornalero` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[empresaId,nombre]` on the table `Sector` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[dni]` on the table `Usuario` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `empresaId` to the `Cuadrilla` table without a default value. This is not possible if the table is not empty.
  - Added the required column `empresaId` to the `Jornalero` table without a default value. This is not possible if the table is not empty.
  - Added the required column `empresaId` to the `RegistroCosecha` table without a default value. This is not possible if the table is not empty.
  - Added the required column `updatedAt` to the `RegistroCosecha` table without a default value. This is not possible if the table is not empty.
  - Added the required column `empresaId` to the `Sector` table without a default value. This is not possible if the table is not empty.
  - Added the required column `apellidos` to the `Usuario` table without a default value. This is not possible if the table is not empty.

*/
-- AlterEnum
ALTER TYPE "Rol" ADD VALUE 'SUPERADMIN';

-- DropForeignKey
ALTER TABLE "Jornalero" DROP CONSTRAINT "Jornalero_cuadrillaId_fkey";

-- DropIndex
DROP INDEX "Cuadrilla_nombre_key";

-- DropIndex
DROP INDEX "Jornalero_dni_key";

-- DropIndex
DROP INDEX "RegistroCosecha_fechaHoraLectura_idx";

-- DropIndex
DROP INDEX "Sector_nombre_key";

-- AlterTable
ALTER TABLE "Cuadrilla" ADD COLUMN     "empresaId" TEXT NOT NULL,
ALTER COLUMN "nombre" SET DATA TYPE VARCHAR(100);

-- AlterTable
ALTER TABLE "Jornalero" ADD COLUMN     "empresaId" TEXT NOT NULL,
ALTER COLUMN "dni" SET DATA TYPE CHAR(8),
ALTER COLUMN "cuadrillaId" DROP NOT NULL;

-- AlterTable
ALTER TABLE "RegistroCosecha" ADD COLUMN     "empresaId" TEXT NOT NULL,
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL;

-- AlterTable
ALTER TABLE "Sector" ADD COLUMN     "empresaId" TEXT NOT NULL,
ALTER COLUMN "nombre" SET DATA TYPE VARCHAR(100);

-- AlterTable
ALTER TABLE "Usuario" ADD COLUMN     "apellidos" VARCHAR(100) NOT NULL,
ADD COLUMN     "dni" CHAR(8),
ADD COLUMN     "empresaId" TEXT,
ADD COLUMN     "telefono" CHAR(9),
ALTER COLUMN "passwordHash" SET DATA TYPE VARCHAR(255);

-- CreateTable
CREATE TABLE "Empresa" (
    "id" TEXT NOT NULL,
    "ruc" CHAR(11) NOT NULL,
    "razonSocial" VARCHAR(150) NOT NULL,
    "direccion" VARCHAR(200),
    "telefono" CHAR(9),
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Empresa_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Empresa_ruc_key" ON "Empresa"("ruc");

-- CreateIndex
CREATE INDEX "Empresa_ruc_idx" ON "Empresa"("ruc");

-- CreateIndex
CREATE INDEX "Cuadrilla_empresaId_idx" ON "Cuadrilla"("empresaId");

-- CreateIndex
CREATE INDEX "Cuadrilla_capatazId_idx" ON "Cuadrilla"("capatazId");

-- CreateIndex
CREATE UNIQUE INDEX "Cuadrilla_empresaId_nombre_key" ON "Cuadrilla"("empresaId", "nombre");

-- CreateIndex
CREATE INDEX "Jornalero_empresaId_idx" ON "Jornalero"("empresaId");

-- CreateIndex
CREATE INDEX "Jornalero_cuadrillaId_idx" ON "Jornalero"("cuadrillaId");

-- CreateIndex
CREATE INDEX "Jornalero_dni_idx" ON "Jornalero"("dni");

-- CreateIndex
CREATE UNIQUE INDEX "Jornalero_empresaId_dni_key" ON "Jornalero"("empresaId", "dni");

-- CreateIndex
CREATE INDEX "RegistroCosecha_empresaId_fechaHoraLectura_idx" ON "RegistroCosecha"("empresaId", "fechaHoraLectura");

-- CreateIndex
CREATE INDEX "RegistroCosecha_capatazId_idx" ON "RegistroCosecha"("capatazId");

-- CreateIndex
CREATE INDEX "RegistroCosecha_sectorId_idx" ON "RegistroCosecha"("sectorId");

-- CreateIndex
CREATE INDEX "Sector_empresaId_idx" ON "Sector"("empresaId");

-- CreateIndex
CREATE UNIQUE INDEX "Sector_empresaId_nombre_key" ON "Sector"("empresaId", "nombre");

-- CreateIndex
CREATE UNIQUE INDEX "Usuario_dni_key" ON "Usuario"("dni");

-- CreateIndex
CREATE INDEX "Usuario_empresaId_idx" ON "Usuario"("empresaId");

-- CreateIndex
CREATE INDEX "Usuario_email_idx" ON "Usuario"("email");

-- CreateIndex
CREATE INDEX "Usuario_dni_idx" ON "Usuario"("dni");

-- AddForeignKey
ALTER TABLE "Usuario" ADD CONSTRAINT "Usuario_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Sector" ADD CONSTRAINT "Sector_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Cuadrilla" ADD CONSTRAINT "Cuadrilla_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Jornalero" ADD CONSTRAINT "Jornalero_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Jornalero" ADD CONSTRAINT "Jornalero_cuadrillaId_fkey" FOREIGN KEY ("cuadrillaId") REFERENCES "Cuadrilla"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RegistroCosecha" ADD CONSTRAINT "RegistroCosecha_empresaId_fkey" FOREIGN KEY ("empresaId") REFERENCES "Empresa"("id") ON DELETE CASCADE ON UPDATE CASCADE;
