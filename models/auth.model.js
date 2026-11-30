import crypto from 'node:crypto';
import Database from './database/Database.js';

const prisma = Database.getInstance().client;

class AuthModel {
  /**
   * Busca un usuario activo por correo electrónico o username
   */
  async findByIdentifier(identifier) {
    const clean = identifier.trim();
    const user = await prisma.usuario.findFirst({
      where: {
        OR: [
          { usr_correo: clean.toLowerCase() },
          { usr_username: clean },
        ],
      },
      include: {
        cliente: true,
        empleado: true,
        usuario_rol: {
          where: { uro_estado: 'A' },
          include: { rol: true },
        },
      },
    });
    return user;
  }

  async findById(usrId) {
    return prisma.usuario.findUnique({
      where: { usr_id: usrId },
      include: {
        cliente: true,
        usuario_rol: {
          where: { uro_estado: 'A' },
          include: { rol: true },
        },
      },
    });
  }

  async existsUsernameOrEmail(username, email) {
    return prisma.usuario.findFirst({
      where: {
        OR: [
          { usr_username: username.trim() },
          { usr_correo: email.trim().toLowerCase() },
        ],
      },
    });
  }

  async existsCedulaOrCliente(cedula) {
    if (!cedula || !cedula.trim()) return false;
    const clean = cedula.trim().toUpperCase();
    const [existingClient, existingUser] = await Promise.all([
      prisma.cliente.findUnique({ where: { cli_ci_ruc: clean } }),
      prisma.usuario.findFirst({ where: { cli_ci_ruc: clean } }),
    ]);
    return Boolean(existingClient || existingUser);
  }

  /**
   * Registra un nuevo cliente y cuenta de usuario con rol USER dentro de una transacción
   * Previene IDOR rechazando cédulas ya asociadas a otro cliente o usuario.
   */
  async registerUser({ username, email, passwordHash, nombre, cedula, telefono, direccion }) {
    const cleanEmail = email.trim().toLowerCase();
    const cleanUsername = username.trim();
    const explicitCedula = cedula?.trim() ? cedula.trim().toUpperCase() : null;

    return prisma.$transaction(async (tx) => {
      // Asegurar que exista el rol USER
      await tx.rol.upsert({
        where: { rol_codigo: 'USER' },
        update: {},
        create: {
          rol_codigo: 'USER',
          rol_nombre: 'Usuario Cliente',
          rol_descripcion: 'Cliente estándar',
        },
      });

      let targetCedula = explicitCedula;
      if (targetCedula) {
        const [dupCli, dupUsr] = await Promise.all([
          tx.cliente.findUnique({ where: { cli_ci_ruc: targetCedula } }),
          tx.usuario.findFirst({ where: { cli_ci_ruc: targetCedula } }),
        ]);
        if (dupCli || dupUsr) {
          const err = new Error('La cédula o RUC ingresado ya está asociado a una cuenta registrada.');
          err.status = 409;
          err.code = 'CEDULA_ALREADY_EXISTS';
          throw err;
        }
      } else {
        // Generar identificador sintético libre de colisiones cuando no se proporciona cédula
        for (let attempt = 0; attempt < 5; attempt++) {
          const candidate = `17${crypto.randomInt(10000000, 99999999)}`;
          const exists = await tx.cliente.findUnique({ where: { cli_ci_ruc: candidate } });
          if (!exists) {
            targetCedula = candidate;
            break;
          }
        }
        if (!targetCedula) {
          throw new Error('No se pudo asignar un identificador único de cliente.');
        }
      }

      const cliente = await tx.cliente.create({
        data: {
          cli_ci_ruc: targetCedula,
          emp_ruc: '1792048592001',
          ciu_codigo: 'UIO',
          cli_nombre: (nombre || cleanUsername).trim(),
          cli_direccion: (direccion || 'Quito, Ecuador').trim(),
          cli_telefono: (telefono || '0990000000').trim(),
          cli_correo: cleanEmail,
          cli_tipo_cliente: 'MINORISTA',
        },
      });

      const usuario = await tx.usuario.create({
        data: {
          usr_username: cleanUsername,
          usr_correo: cleanEmail,
          usr_password_hash: passwordHash,
          cli_ci_ruc: cliente.cli_ci_ruc,
          usr_estado: 'A',
        },
      });

      await tx.usuario_rol.create({
        data: {
          usr_id: usuario.usr_id,
          rol_codigo: 'USER',
          uro_estado: 'A',
        },
      });

      return this.formatUser(
        await tx.usuario.findUnique({
          where: { usr_id: usuario.usr_id },
          include: {
            cliente: true,
            usuario_rol: { include: { rol: true } },
          },
        })
      );
    });
  }

  async updateLastAccess(usrId) {
    await prisma.usuario.update({
      where: { usr_id: usrId },
      data: { usr_ultimo_acceso: new Date() },
    });
  }

  formatUser(user) {
    if (!user) return null;
    const roles = (user.usuario_rol || []).map((ur) => ur.rol_codigo.toLowerCase());
    const primaryRole = roles.includes('admin') ? 'admin' : roles[0] || 'user';

    return {
      id: user.usr_id,
      username: user.usr_username,
      email: user.usr_correo,
      role: primaryRole,
      roles,
      nombre: user.cliente?.cli_nombre || user.empleado?.ple_nombre || user.usr_username,
      cedula: user.cli_ci_ruc || user.ple_cedula || null,
      telefono: user.cliente?.cli_telefono || null,
      direccion: user.cliente?.cli_direccion || null,
    };
  }
}

export default new AuthModel();
