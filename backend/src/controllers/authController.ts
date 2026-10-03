import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import prisma from '../lib/prisma';


// Generar Token JWT
const generateToken = (id: string, empresaId: string | null, rol: string) => {
  return jwt.sign({ id, empresaId, rol }, process.env.JWT_SECRET as string, {
    expiresIn: '30d', // El token dura 30 días (ideal para offline/móvil)
  });
};

// @route   POST /api/auth/login
// @desc    Autenticar usuario y obtener token
// @access  Público
export const loginUser = async (req: Request, res: Response): Promise<void> => {
  const { identificador, password } = req.body; // Identificador puede ser email o DNI

  try {
    // Buscar usuario por email o DNI
    const usuario = await prisma.usuario.findFirst({
      where: {
        OR: [
          { email: identificador },
          { dni: identificador }
        ],
        activo: true // Solo usuarios activos pueden loguearse
      },
    });

    if (!usuario) {
      res.status(401).json({ error: 'Credenciales inválidas' });
      return;
    }

    // Verificar contraseña encriptada
    const passwordMatch = await bcrypt.compare(password, usuario.passwordHash);

    if (passwordMatch) {
      res.json({
        message: 'Login exitoso',
        usuario: {
          id: usuario.id,
          nombre: usuario.nombre,
          apellidos: usuario.apellidos,
          email: usuario.email,
          rol: usuario.rol,
          empresaId: usuario.empresaId,
        },
        token: generateToken(usuario.id, usuario.empresaId, usuario.rol),
      });
    } else {
      res.status(401).json({ error: 'Credenciales inválidas' });
    }
  } catch (error) {
    console.error('Error en login:', error);
    res.status(500).json({ error: 'Error del servidor' });
  }
};

// @route   POST /api/auth/register-company
// @desc    Registrar una nueva empresa (SaaS) y su primer usuario Administrador
// @access  Público
export const registerCompany = async (req: Request, res: Response): Promise<void> => {
  const { ruc, razonSocial, direccion, telefonoEmpresa, adminNombre, adminApellidos, adminEmail, adminPassword } = req.body;

  try {
    // 1. Verificar si el RUC o el Email ya existen
    const empresaExistente = await prisma.empresa.findUnique({ where: { ruc } });
    if (empresaExistente) {
      res.status(400).json({ error: 'Ya existe una empresa registrada con este RUC.' });
      return;
    }

    const usuarioExistente = await prisma.usuario.findFirst({ where: { email: adminEmail } });
    if (usuarioExistente) {
      res.status(400).json({ error: 'El email del administrador ya está en uso.' });
      return;
    }

    // 2. Encriptar la contraseña del admin
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(adminPassword, salt);

    // 3. Crear Empresa y Usuario Admin en una transacción
    const nuevaEmpresa = await prisma.$transaction(async (tx) => {
      const empresa = await tx.empresa.create({
        data: {
          ruc,
          razonSocial,
          direccion,
          telefono: telefonoEmpresa,
        }
      });

      await tx.usuario.create({
        data: {
          empresaId: empresa.id,
          nombre: adminNombre,
          apellidos: adminApellidos,
          email: adminEmail,
          passwordHash: hashedPassword,
          rol: 'ADMINISTRADOR', // El primer usuario es el admin de la empresa
        }
      });

      return empresa;
    });

    res.status(201).json({
      message: 'Empresa registrada exitosamente. Ya puede iniciar sesión.',
      empresa: nuevaEmpresa
    });
  } catch (error) {
    console.error('Error en registro de empresa:', error);
    res.status(500).json({ error: 'Error del servidor al registrar la empresa.' });
  }
};

// @route   POST /api/auth/register
// @desc    Registrar un nuevo usuario (capataz, admin, etc.)
// @access  Privado (Solo Administradores deberían crear usuarios en un entorno real)
export const registerUser = async (req: Request, res: Response): Promise<void> => {
  const { empresaId, dni, nombre, apellidos, email, telefono, password, rol } = req.body;

  try {
    // Verificar si el usuario ya existe (por email o DNI)
    const usuarioExistente = await prisma.usuario.findFirst({
      where: {
        OR: [
          { email },
          { dni }
        ]
      }
    });

    if (usuarioExistente) {
      res.status(400).json({ error: 'El usuario ya existe (DNI o Email duplicado)' });
      return;
    }

    if (telefono) {
      const telDuplicado = await prisma.usuario.findFirst({
        where: { telefono, empresaId }
      });
      if (telDuplicado) {
        res.status(400).json({ error: 'El número de teléfono ya está en uso por otro usuario.' });
        return;
      }
    }

    // Encriptar la contraseña (Salt de 10 rondas es estándar seguro)
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Crear usuario
    const nuevoUsuario = await prisma.usuario.create({
      data: {
        empresaId,
        dni,
        nombre,
        apellidos,
        email,
        telefono,
        passwordHash: hashedPassword,
        rol: rol || 'CAPATAZ', // Por defecto creamos capataces
      },
    });

    // Devolvemos los datos (sin el hash de la contraseña)
    res.status(201).json({
      message: 'Usuario creado exitosamente',
      usuario: {
        id: nuevoUsuario.id,
        nombre: nuevoUsuario.nombre,
        email: nuevoUsuario.email,
        rol: nuevoUsuario.rol,
      }
    });
  } catch (error) {
    console.error('Error en registro:', error);
    res.status(500).json({ error: 'Error del servidor al registrar usuario' });
  }
};
