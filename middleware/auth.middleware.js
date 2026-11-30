import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import Database from '../models/database/Database.js';

dotenv.config();
const prisma = Database.getInstance().client;

const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET no está configurado en las variables de entorno.');
  }
  return secret;
};

/**
 * Middleware de autenticación JWT (Authorization: Bearer <token>)
 */
export const verifyJWT = async (req, res, next) => {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      error: {
        code: 'UNAUTHORIZED',
        message: 'Acceso denegado. Se requiere token Bearer válido.',
      },
    });
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return res.status(401).json({
      success: false,
      error: {
        code: 'UNAUTHORIZED',
        message: 'Token JWT vacío o malformado.',
      },
    });
  }

  try {
    const decoded = jwt.verify(token, getJwtSecret());
    const dbUser = await prisma.usuario.findUnique({
      where: { usr_id: decoded.id },
      select: { usr_estado: true },
    });
    if (!dbUser || dbUser.usr_estado !== 'A') {
      return res.status(401).json({
        success: false,
        error: {
          code: 'USER_INACTIVE',
          message: 'La cuenta asociada a este token está deshabilitada o no existe.',
        },
      });
    }
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({
      success: false,
      error: {
        code: err.name === 'TokenExpiredError' ? 'TOKEN_EXPIRED' : 'INVALID_TOKEN',
        message:
          err.name === 'TokenExpiredError'
            ? 'Tu sesión ha expirado. Inicia sesión nuevamente.'
            : 'Token de autenticación inválido.',
      },
    });
  }
};

/**
 * Middleware de autorización por rol (RBAC)
 * @param {...string} allowedRoles - Roles permitidos (ej. 'admin', 'user')
 */
export const requireRole = (...allowedRoles) => {
  const normalizedAllowed = allowedRoles.map((r) => r.toLowerCase());

  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: { code: 'UNAUTHORIZED', message: 'Usuario no autenticado.' },
      });
    }

    const userRoles = Array.isArray(req.user.roles)
      ? req.user.roles.map((r) => String(r).toLowerCase())
      : [String(req.user.role || '').toLowerCase()];

    const hasAccess = userRoles.some((r) => normalizedAllowed.includes(r));
    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        error: {
          code: 'FORBIDDEN',
          message: 'No tienes permisos suficientes para realizar esta acción.',
        },
      });
    }

    next();
  };
};
