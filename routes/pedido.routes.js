import { Router } from 'express';
import pedidoController from '../controllers/pedido.controller.js';
import { verifyJWT, requireRole } from '../middleware/auth.middleware.js';
import { validateOrderCreate, validateOrderStatusUpdate } from '../middleware/validation.middleware.js';

const router = Router();

// Crear pedido (user o admin)
router.post(
  '/',
  verifyJWT,
  requireRole('user', 'admin'),
  validateOrderCreate,
  (req, res, next) => pedidoController.create(req, res, next)
);

// Consultar pedidos del usuario autenticado
router.get(
  '/mis-pedidos',
  verifyJWT,
  requireRole('user', 'admin'),
  (req, res, next) => pedidoController.getMyOrders(req, res, next)
);

// Consultar todos los pedidos (solo admin)
router.get(
  '/',
  verifyJWT,
  requireRole('admin'),
  (req, res, next) => pedidoController.getAll(req, res, next)
);

// Actualizar estado de un pedido (solo admin)
router.patch(
  '/:id/estado',
  verifyJWT,
  requireRole('admin'),
  validateOrderStatusUpdate,
  (req, res, next) => pedidoController.updateStatus(req, res, next)
);

export default router;
