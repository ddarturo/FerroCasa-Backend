import { Router } from 'express';
import Database from '../models/database/Database.js';

const router = Router();
const prisma = Database.getInstance().client;

/**
 * Endpoint público de ciudades registradas para cobertura de entregas y checkout.
 */
router.get('/', async (req, res, next) => {
  try {
    const rows = await prisma.ciudad.findMany({
      include: { provincia: true },
      orderBy: { ciu_nombre: 'asc' },
    });

    const data = rows.map((c) => ({
      codigo: c.ciu_codigo,
      nombre: c.ciu_nombre,
      provinciaCodigo: c.pro_codigo,
      provincia: c.provincia?.pro_descripcion || '',
      tiempoEntregaHoras: c.ciu_tiempo_entrega_h,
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
