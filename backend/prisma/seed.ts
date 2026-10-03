/**
 * SEED COMPLETO OPTIMIZADO - Sistema de Trazabilidad NFC
 * Usa createMany() para insertar registros en lote (mucho más rápido)
 */
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

function randomBetween(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomNfcUid(): string {
  return Array.from({ length: 4 }, () =>
    Math.floor(Math.random() * 256).toString(16).padStart(2, '0').toUpperCase()
  ).join(':');
}

function daysAgo(n: number, hour: number, minute: number): Date {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(hour, minute, 0, 0);
  return d;
}

async function main() {
  console.log('\n🌱 Iniciando seed optimizado...\n');

  const salt = await bcrypt.genSalt(10);
  const hashComun = await bcrypt.hash('123456', salt);

  // 1. EMPRESA
  const empresa = await prisma.empresa.upsert({
    where: { ruc: '20123456789' },
    update: {},
    create: {
      razonSocial: 'Agrícola del Sur Sociedad Anónima Cerrada',
      ruc: '20123456789',
      direccion: 'Km 42, Panamericana Sur, Ica, Perú',
      telefono: '956123456',
    },
  });
  console.log('✅ Empresa:', empresa.razonSocial);

  // 2. SUPERADMIN
  await prisma.usuario.upsert({
    where: { email: 'superadmin@nfc.com' },
    update: {},
    create: { nombre: 'Leo', apellidos: 'Saba', email: 'superadmin@nfc.com', dni: '00000000', passwordHash: hashComun, rol: 'SUPERADMIN' },
  });

  // 3. ADMIN
  const admin = await prisma.usuario.upsert({
    where: { email: 'admin@agricolasur.com' },
    update: {},
    create: { nombre: 'Gabriel', apellidos: 'Contreras Ruiz', email: 'admin@agricolasur.com', dni: '11111111', passwordHash: hashComun, rol: 'ADMINISTRADOR', empresaId: empresa.id },
  });

  // 4. CAPATACES
  const capataz1 = await prisma.usuario.upsert({
    where: { email: 'capataz@agricolasur.com' },
    update: {},
    create: { nombre: 'Wilmer', apellidos: 'Mendoza Valdivia', email: 'capataz@agricolasur.com', dni: '22222222', passwordHash: hashComun, rol: 'CAPATAZ', empresaId: empresa.id },
  });
  const capataz2 = await prisma.usuario.upsert({
    where: { email: 'capataz2@agricolasur.com' },
    update: {},
    create: { nombre: 'Carlos', apellidos: 'Quispe Huamán', email: 'capataz2@agricolasur.com', dni: '33333333', passwordHash: hashComun, rol: 'CAPATAZ', empresaId: empresa.id },
  });
  console.log('✅ Usuarios: SuperAdmin, Admin, 2 Capataces');

  // 5. FUNDOS Y LOTES
  const f1 = await prisma.fundo.upsert({ where: { empresaId_nombre: { empresaId: empresa.id, nombre: 'Fundo Norte' } }, update: {}, create: { empresaId: empresa.id, nombre: 'Fundo Norte' } });
  const f2 = await prisma.fundo.upsert({ where: { empresaId_nombre: { empresaId: empresa.id, nombre: 'Fundo Sur' } }, update: {}, create: { empresaId: empresa.id, nombre: 'Fundo Sur' } });
  
  const l1 = await prisma.lote.upsert({ where: { fundoId_nombre: { fundoId: f1.id, nombre: 'Lote 1 - Vid' } }, update: {}, create: { fundoId: f1.id, nombre: 'Lote 1 - Vid', hectareas: 8.5 } });
  const l2 = await prisma.lote.upsert({ where: { fundoId_nombre: { fundoId: f2.id, nombre: 'Lote A - Mango' } }, update: {}, create: { fundoId: f2.id, nombre: 'Lote A - Mango', hectareas: 6.2 } });
  console.log('✅ 2 Fundos y 2 Lotes');

  // 6. CUADRILLAS
  const c1 = await prisma.cuadrilla.upsert({ where: { empresaId_nombre: { empresaId: empresa.id, nombre: 'Cuadrilla Los Halcones' } }, update: {}, create: { empresaId: empresa.id, nombre: 'Cuadrilla Los Halcones', capatazId: capataz1.id } });
  const c2 = await prisma.cuadrilla.upsert({ where: { empresaId_nombre: { empresaId: empresa.id, nombre: 'Cuadrilla Los Cóndores' } }, update: {}, create: { empresaId: empresa.id, nombre: 'Cuadrilla Los Cóndores', capatazId: capataz2.id } });
  console.log('✅ 2 Cuadrillas');

  // 7. JORNALEROS
  const jornalerosData = [
    { dni: '41111111', nombres: 'Juan', apellidos: 'Quispe Pérez', cuadrillaId: c1.id },
    { dni: '41111112', nombres: 'María', apellidos: 'Ramos Huamán', cuadrillaId: c1.id },
    { dni: '41111113', nombres: 'Roberto', apellidos: 'Gómez Salazar', cuadrillaId: c1.id },
    { dni: '41111114', nombres: 'Ana Belén', apellidos: 'Condori Flores', cuadrillaId: c1.id },
    { dni: '41111115', nombres: 'Pedro', apellidos: 'Ccopa Ticona', cuadrillaId: c1.id },
    { dni: '41111116', nombres: 'Lucía', apellidos: 'Mamani Flores', cuadrillaId: c1.id },
    { dni: '41111117', nombres: 'Edgar', apellidos: 'Huanca Vila', cuadrillaId: c1.id },
    { dni: '42222221', nombres: 'Rosa', apellidos: 'Chávez Medina', cuadrillaId: c2.id },
    { dni: '42222222', nombres: 'Fernando', apellidos: 'Lipa Cusi', cuadrillaId: c2.id },
    { dni: '42222223', nombres: 'Gladys', apellidos: 'Coila Turpo', cuadrillaId: c2.id },
    { dni: '42222224', nombres: 'Ricardo', apellidos: 'Apaza Mamani', cuadrillaId: c2.id },
    { dni: '42222225', nombres: 'Elena', apellidos: 'Puma Quispe', cuadrillaId: c2.id },
    { dni: '42222226', nombres: 'Marco', apellidos: 'Calla Larico', cuadrillaId: c2.id },
    { dni: '42222227', nombres: 'Silvia', apellidos: 'Tapia Aro', cuadrillaId: c2.id },
    { dni: '42222228', nombres: 'Héctor', apellidos: 'Zarate Llano', cuadrillaId: c2.id },
  ];

  const jornaleros: Array<{ id: string; cuadrillaId: string }> = [];
  for (const j of jornalerosData) {
    const jornalero = await prisma.jornalero.upsert({
      where: { empresaId_dni: { empresaId: empresa.id, dni: j.dni } },
      update: {},
      create: { empresaId: empresa.id, nfcUid: randomNfcUid(), ...j },
    });
    jornaleros.push({ id: jornalero.id, cuadrillaId: jornalero.cuadrillaId! });
  }
  console.log(`✅ ${jornaleros.length} Jornaleros con UIDs NFC`);

  // 8. REGISTROS DE COSECHA – createMany en bloques por día
  console.log('\n📦 Generando registros de cosecha (createMany en lote)...');

  // Borrar registros previos para evitar conflictos de UUID
  await prisma.registroCosecha.deleteMany({ where: { empresaId: empresa.id } });

  const registros: Array<{
    id: string;
    empresaId: string;
    jornaleroId: string;
    capatazId: string;
    loteId: string;
    cantidadJabas: number;
    fechaHoraLectura: Date;
    syncStatus: 'SINCRONIZADO';
  }> = [];

  for (let dia = 6; dia >= 0; dia--) {
    for (const jornalero of jornaleros) {
      const escaneosMañana = randomBetween(3, 8);
      const escaneosTarde = randomBetween(2, 6);
      const totalEscaneos = escaneosMañana + escaneosTarde;
      const loteId = jornalero.cuadrillaId === c1.id ? l1.id : l2.id;
      const capatazId = jornalero.cuadrillaId === c1.id ? capataz1.id : capataz2.id;

      for (let e = 0; e < totalEscaneos; e++) {
        const esMañana = e < escaneosMañana;
        const hora = esMañana ? randomBetween(6, 11) : randomBetween(13, 17);
        registros.push({
          id: crypto.randomUUID(),
          empresaId: empresa.id,
          jornaleroId: jornalero.id,
          capatazId,
          loteId,
          cantidadJabas: Math.random() > 0.3 ? 1 : 2,
          fechaHoraLectura: daysAgo(dia, hora, randomBetween(0, 59)),
          syncStatus: 'SINCRONIZADO',
        });
      }
    }
  }

  // Insertar en lotes de 500
  const BATCH_SIZE = 500;
  for (let i = 0; i < registros.length; i += BATCH_SIZE) {
    await prisma.registroCosecha.createMany({ data: registros.slice(i, i + BATCH_SIZE) });
    process.stdout.write(`  → ${Math.min(i + BATCH_SIZE, registros.length)}/${registros.length} registros insertados\r`);
  }

  console.log(`\n✅ ${registros.length} registros de cosecha creados\n`);
  console.log('╔══════════════════════════════════════════════════╗');
  console.log('║           CREDENCIALES DE ACCESO                ║');
  console.log('╠══════════════════════════════════════════════════╣');
  console.log('║ Contraseña para todas las cuentas: 123456        ║');
  console.log('╠══════════════════════════════════════════════════╣');
  console.log('║ SUPERADMIN → superadmin@nfc.com                  ║');
  console.log('║ ADMIN      → admin@agricolasur.com               ║');
  console.log('║ CAPATAZ 1  → capataz@agricolasur.com             ║');
  console.log('║ CAPATAZ 2  → capataz2@agricolasur.com            ║');
  console.log('╚══════════════════════════════════════════════════╝\n');
}

main()
  .catch((e) => { console.error('\n❌ Error:', e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
