import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import authModel from '../models/auth.model.js';

const signToken = (user) => {
  return jwt.sign(
    {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
      roles: user.roles,
      cli_ci_ruc: user.cedula,
      nombre: user.nombre,
    },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '8h' }
  );
};

class AuthController {
  async login(req, res, next) {
    try {
      const identifier = req.body.identifier || req.body.email || req.body.username;
      const { password } = req.body;

      const userRow = await authModel.findByIdentifier(identifier);
      if (!userRow || userRow.usr_estado !== 'A') {
        return res.status(401).json({
          success: false,
          error: {
            code: 'INVALID_CREDENTIALS',
            message: 'Usuario o contraseña incorrectos.',
          },
        });
      }

      const validPassword = await bcrypt.compare(password, userRow.usr_password_hash);
      if (!validPassword) {
        return res.status(401).json({
          success: false,
          error: {
            code: 'INVALID_CREDENTIALS',
            message: 'Usuario o contraseña incorrectos.',
          },
        });
      }

      await authModel.updateLastAccess(userRow.usr_id);
      const user = authModel.formatUser(userRow);
      const token = signToken(user);

      return res.status(200).json({
        success: true,
        message: 'Inicio de sesión exitoso.',
        token,
        user,
      });
    } catch (err) {
      next(err);
    }
  }

  async register(req, res, next) {
    try {
      const { username, email, password, nombre, cedula, telefono, direccion } = req.body;

      const existing = await authModel.existsUsernameOrEmail(username, email);
      if (existing) {
        return res.status(409).json({
          success: false,
          error: {
            code: 'USER_ALREADY_EXISTS',
            message: 'El nombre de usuario o correo electrónico ya está registrado.',
          },
        });
      }

      if (cedula && (await authModel.existsCedulaOrCliente(cedula))) {
        return res.status(409).json({
          success: false,
          error: {
            code: 'CEDULA_ALREADY_EXISTS',
            message: 'La cédula o RUC ingresado ya está asociado a otra cuenta.',
          },
        });
      }

      const passwordHash = await bcrypt.hash(password, 10);
      const user = await authModel.registerUser({
        username,
        email,
        passwordHash,
        nombre,
        cedula,
        telefono,
        direccion,
      });

      const token = signToken(user);

      return res.status(201).json({
        success: true,
        message: 'Cuenta registrada exitosamente.',
        token,
        user,
      });
    } catch (err) {
      next(err);
    }
  }

  async me(req, res, next) {
    try {
      const userRow = await authModel.findById(req.user.id);
      if (!userRow) {
        return res.status(404).json({
          success: false,
          error: { code: 'USER_NOT_FOUND', message: 'Usuario no encontrado.' },
        });
      }
      return res.status(200).json({
        success: true,
        user: authModel.formatUser(userRow),
      });
    } catch (err) {
      next(err);
    }
  }
}

export default new AuthController();
