import { Router } from 'express';
import Database from '../models/database/Database.js';

const router = Router();
const prisma = Database.getInstance().client;

/**
 * Endpoint público de sucursales habilitadas para retiro en tienda y selección de tienda activa.
 */
router.get('/', async (req, res, next) => {
  try {
    const rows = await prisma.sucursal.findMany({
      where: { suc_permite_retiro: 'S' },
      include: { ciudad: { include: { provincia: true } } },
      orderBy: { suc_codigo: 'asc' },
    });

    const data = rows.map((s) => ({
      codigo: s.suc_codigo,
      descripcion: s.suc_descripcion,
      direccion: s.suc_direccion,
      telefono: s.suc_telefono,
      correo: s.suc_correo,
      horario: s.suc_horario || 'Lun-Sáb 08:30 - 18:30',
      ciudadCodigo: s.ciu_codigo,
      ciudad: s.ciudad?.ciu_nombre || 'Quito, Pichincha',
      tiempoEntregaHoras: s.ciudad?.ciu_tiempo_entrega_h ?? 24,
    }));

    return res.status(200).json({
      success: true,
      count: data.length,
      data,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
