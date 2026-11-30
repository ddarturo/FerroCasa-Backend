import { Router } from 'express';
import productoController from '../controllers/producto.controller.js';
import { verifyJWT, requireRole } from '../middleware/auth.middleware.js';
import { paginationMiddleware } from '../middleware/pagination.middleware.js';
import {
  validateProductId,
  validateProductCreate,
  validateProductUpdate,
} from '../middleware/validation.middleware.js';

const router = Router();

// Rutas públicas (con paginación defensiva)
router.get('/', paginationMiddleware, (req, res, next) => productoController.getAll(req, res, next));
router.get('/:id', validateProductId, (req, res, next) => productoController.getById(req, res, next));

// Rutas protegidas (JWT + Rol ADMIN)
router.post(
  '/',
  verifyJWT,
  requireRole('admin'),
  validateProductCreate,
  (req, res, next) => productoController.create(req, res, next)
);

router.put(
  '/:id',
  verifyJWT,
  requireRole('admin'),
  validateProductUpdate,
  (req, res, next) => productoController.update(req, res, next)
);

router.delete(
  '/:id',
  verifyJWT,
  requireRole('admin'),
  validateProductId,
  (req, res, next) => productoController.remove(req, res, next)
);

export default router;
