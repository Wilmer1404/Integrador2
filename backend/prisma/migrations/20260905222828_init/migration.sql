-- CreateEnum
CREATE TYPE "Rol" AS ENUM ('ADMINISTRADOR', 'CAPATAZ');

-- CreateEnum
CREATE TYPE "SyncStatus" AS ENUM ('PENDIENTE', 'SINCRONIZADO', 'CONFLICTO');

-- CreateTable
CREATE TABLE "Usuario" (
    "id" TEXT NOT NULL,
    "nombre" VARCHAR(100) NOT NULL,
    "email" VARCHAR(150) NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "rol" "Rol" NOT NULL DEFAULT 'CAPATAZ',
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Usuario_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Sector" (
    "id" TEXT NOT NULL,
    "nombre" VARCHAR(50) NOT NULL,
    "hectareas" DOUBLE PRECISION,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Sector_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Cuadrilla" (
    "id" TEXT NOT NULL,
    "nombre" VARCHAR(50) NOT NULL,
    "capatazId" TEXT NOT NULL,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Cuadrilla_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Jornalero" (
    "id" TEXT NOT NULL,
    "nfcUid" VARCHAR(100) NOT NULL,
    "dni" VARCHAR(15) NOT NULL,
    "nombres" VARCHAR(100) NOT NULL,
    "apellidos" VARCHAR(100) NOT NULL,
    "cuadrillaId" TEXT NOT NULL,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Jornalero_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RegistroCosecha" (
    "id" TEXT NOT NULL,
    "jornaleroId" TEXT NOT NULL,
    "capatazId" TEXT NOT NULL,
    "sectorId" TEXT NOT NULL,
    "cantidadJabas" INTEGER NOT NULL DEFAULT 1,
    "fechaHoraLectura" TIMESTAMP(3) NOT NULL,
    "syncStatus" "SyncStatus" NOT NULL DEFAULT 'SINCRONIZADO',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RegistroCosecha_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Usuario_email_key" ON "Usuario"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Sector_nombre_key" ON "Sector"("nombre");

-- CreateIndex
CREATE UNIQUE INDEX "Cuadrilla_nombre_key" ON "Cuadrilla"("nombre");

-- CreateIndex
CREATE UNIQUE INDEX "Jornalero_nfcUid_key" ON "Jornalero"("nfcUid");

-- CreateIndex
CREATE UNIQUE INDEX "Jornalero_dni_key" ON "Jornalero"("dni");

-- CreateIndex
CREATE INDEX "Jornalero_nfcUid_idx" ON "Jornalero"("nfcUid");

-- CreateIndex
CREATE INDEX "RegistroCosecha_fechaHoraLectura_idx" ON "RegistroCosecha"("fechaHoraLectura");

-- CreateIndex
CREATE INDEX "RegistroCosecha_syncStatus_idx" ON "RegistroCosecha"("syncStatus");

-- CreateIndex
CREATE INDEX "RegistroCosecha_jornaleroId_idx" ON "RegistroCosecha"("jornaleroId");

-- AddForeignKey
ALTER TABLE "Cuadrilla" ADD CONSTRAINT "Cuadrilla_capatazId_fkey" FOREIGN KEY ("capatazId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Jornalero" ADD CONSTRAINT "Jornalero_cuadrillaId_fkey" FOREIGN KEY ("cuadrillaId") REFERENCES "Cuadrilla"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RegistroCosecha" ADD CONSTRAINT "RegistroCosecha_jornaleroId_fkey" FOREIGN KEY ("jornaleroId") REFERENCES "Jornalero"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RegistroCosecha" ADD CONSTRAINT "RegistroCosecha_capatazId_fkey" FOREIGN KEY ("capatazId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RegistroCosecha" ADD CONSTRAINT "RegistroCosecha_sectorId_fkey" FOREIGN KEY ("sectorId") REFERENCES "Sector"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
