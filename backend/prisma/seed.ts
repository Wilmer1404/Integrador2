import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log(' Iniciando inyección de datos de prueba...');

  // 1. Encriptar contraseñas (la misma para todos por simplicidad)
  const salt = await bcrypt.genSalt(10);
  const hashComun = await bcrypt.hash('123456', salt);

  // 2. Crear al SUPERADMIN (No pertenece a ninguna empresa, es el dueño del SaaS)
  const superAdmin = await prisma.usuario.upsert({
    where: { email: 'superadmin@nfc.com' },
    update: {},
    create: {
      nombre: 'Leo',
      apellidos: 'Saba',
      email: 'superadmin@nfc.com',
      dni: '00000000',
      passwordHash: hashComun,
      rol: 'SUPERADMIN',
    },
  });
  console.log(' SuperAdmin creado:', superAdmin.email);

  // 3. Crear una Empresa Cliente Falsa
  const empresaPrueba = await prisma.empresa.upsert({
    where: { ruc: '20123456789' },
    update: {},
    create: {
      razonSocial: 'Agrícola del Sur Sociedad Anónima Cerrada',
      ruc: '20123456789',
      direccion: 'Valle de Ica, Perú',
    },
  });
  console.log(' Empresa creada:', empresaPrueba.razonSocial);

  // 4. Crear un ADMINISTRADOR (El gerente de esa empresa)
  const administrador = await prisma.usuario.upsert({
    where: { email: 'admin@agricolasur.com' },
    update: {},
    create: {
      nombre: 'Gabriel',
      apellidos: 'Gerente',
      email: 'admin@agricolasur.com',
      dni: '11111111',
      passwordHash: hashComun,
      rol: 'ADMINISTRADOR',
      empresaId: empresaPrueba.id, // Asignado a la empresa
    },
  });
  console.log(' Administrador creado:', administrador.email);

  // 5. Crear un CAPATAZ (El que usa la App Móvil en el campo)
  const capataz = await prisma.usuario.upsert({
    where: { email: 'capataz@agricolasur.com' },
    update: {},
    create: {
      nombre: 'Wilmer',
      apellidos: 'Jefe de Campo',
      email: 'capataz@agricolasur.com',
      dni: '22222222',
      passwordHash: hashComun,
      rol: 'CAPATAZ',
      empresaId: empresaPrueba.id, // Trabaja en la misma empresa
    },
  });
  console.log(' Capataz creado:', capataz.email);

  console.log('¡Seed finalizado con éxito!');
  console.log('--------------------------------------------------');
  console.log('Usa la contraseña "123456" para iniciar sesión en cualquier cuenta.');
}

main()
  .catch((e) => {
    console.error('Error al insertar datos:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
