import { Router } from 'express';
import authRoutes from './auth.routes.js';
import productoRoutes from './producto.routes.js';
import pedidoRoutes from './pedido.routes.js';
import adminRoutes from './admin.routes.js';
import compraRoutes from './compra.routes.js';
import sucursalRoutes from './sucursal.routes.js';
import ciudadRoutes from './ciudad.routes.js';

const router = Router();

router.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'API FerroCasa Reto2 activa',
    timestamp: new Date().toISOString(),
  });
});

router.use('/auth', authRoutes);
router.use('/productos', productoRoutes);
router.use('/pedidos', pedidoRoutes);
router.use('/admin', adminRoutes);
router.use('/compras', compraRoutes);
router.use('/sucursales', sucursalRoutes);
router.use('/ciudades', ciudadRoutes);

export default router;
