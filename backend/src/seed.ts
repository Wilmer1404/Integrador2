import bcrypt from 'bcryptjs';
import prisma from './lib/prisma';
import dotenv from 'dotenv';

dotenv.config();

async function main() {
  console.log('🌱 Iniciando siembra de datos iniciales...');

  // 1. Crear o buscar Empresa demo
  const empresa = await prisma.empresa.upsert({
    where: { ruc: '20123456789' },
    update: {},
    create: {
      ruc: '20123456789',
      razonSocial: 'Agrícola San Gabriel S.A.C.',
      direccion: 'Valle de Ica, Lote 45',
      telefono: '987654321',
      activo: true,
    },
  });

  console.log(`🏢 Empresa lista: ${empresa.razonSocial} (ID: ${empresa.id})`);

  // Encriptar contraseñas
  const salt = await bcrypt.genSalt(10);
  const passwordHashAdmin = await bcrypt.hash('Admin123!', salt);
  const passwordHashCapataz = await bcrypt.hash('Capataz123!', salt);

  // 2. Crear usuario ADMINISTRADOR
  const admin = await prisma.usuario.upsert({
    where: { email: 'admin@agro.com' },
    update: { passwordHash: passwordHashAdmin, empresaId: empresa.id },
    create: {
      empresaId: empresa.id,
      dni: '12345678',
      nombre: 'Gabriel',
      apellidos: 'Administrador',
      email: 'admin@agro.com',
      telefono: '999888777',
      passwordHash: passwordHashAdmin,
      rol: 'ADMINISTRADOR',
      activo: true,
    },
  });

  console.log(`👤 Administrador listo:`);
  console.log(`   Email: ${admin.email}`);
  console.log(`   DNI: ${admin.dni}`);
  console.log(`   Contraseña: Admin123!`);

  // 3. Crear usuario CAPATAZ
  const capataz = await prisma.usuario.upsert({
    where: { email: 'capataz@agro.com' },
    update: { passwordHash: passwordHashCapataz, empresaId: empresa.id },
    create: {
      empresaId: empresa.id,
      dni: '87654321',
      nombre: 'Carlos',
      apellidos: 'López Capataz',
      email: 'capataz@agro.com',
      telefono: '988777666',
      passwordHash: passwordHashCapataz,
      rol: 'CAPATAZ',
      activo: true,
    },
  });

  console.log(`👤 Capataz listo:`);
  console.log(`   Email: ${capataz.email}`);
  console.log(`   DNI: ${capataz.dni}`);
  console.log(`   Contraseña: Capataz123!`);

  // 4. Crear Sectores demo
  const sector1 = await prisma.sector.upsert({
    where: {
      empresaId_nombre: {
        empresaId: empresa.id,
        nombre: 'Sector Norte - Vid Red Globe',
      },
    },
    update: {},
    create: {
      empresaId: empresa.id,
      nombre: 'Sector Norte - Vid Red Globe',
      hectareas: 14.5,
      activo: true,
    },
  });

  const sector2 = await prisma.sector.upsert({
    where: {
      empresaId_nombre: {
        empresaId: empresa.id,
        nombre: 'Sector Sur - Vid Sweet Globe',
      },
    },
    update: {},
    create: {
      empresaId: empresa.id,
      nombre: 'Sector Sur - Vid Sweet Globe',
      hectareas: 18.2,
      activo: true,
    },
  });

  // 5. Crear Cuadrilla demo
  const cuadrilla = await prisma.cuadrilla.upsert({
    where: {
      empresaId_nombre: {
        empresaId: empresa.id,
        nombre: 'Cuadrilla Los Halcones',
      },
    },
    update: {},
    create: {
      empresaId: empresa.id,
      nombre: 'Cuadrilla Los Halcones',
      capatazId: capataz.id,
      activo: true,
    },
  });

  // 6. Crear Jornaleros demo con tarjeta NFC física
  await prisma.jornalero.upsert({
    where: { nfcUid: '04:A1:B2:C3:D4:E5:F6' },
    update: {},
    create: {
      empresaId: empresa.id,
      nfcUid: '04:A1:B2:C3:D4:E5:F6',
      dni: '71234567',
      nombres: 'Pedro',
      apellidos: 'Gómez Quispe',
      cuadrillaId: cuadrilla.id,
      activo: true,
    },
  });

  await prisma.jornalero.upsert({
    where: { nfcUid: '04:12:34:56:78:9A:BC' },
    update: {},
    create: {
      empresaId: empresa.id,
      nfcUid: '04:12:34:56:78:9A:BC',
      dni: '72345678',
      nombres: 'María',
      apellidos: 'Rosas Huamán',
      cuadrillaId: cuadrilla.id,
      activo: true,
    },
  });

  console.log('✅ Datos de prueba sembrados exitosamente.');
}

main()
  .catch((e) => {
    console.error('❌ Error en el seeder:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
