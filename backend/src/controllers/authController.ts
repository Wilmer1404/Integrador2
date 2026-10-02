import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';

// Instancia de Prisma Client
const prisma = new PrismaClient();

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
