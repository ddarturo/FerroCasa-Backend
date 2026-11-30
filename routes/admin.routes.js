import { Router } from 'express';
import adminController from '../controllers/admin.controller.js';
import { verifyJWT, requireRole } from '../middleware/auth.middleware.js';

const router = Router();

// Visor completo de todas las tablas principales (solo admin)
router.get('/tablas', verifyJWT, requireRole('admin'), (req, res, next) =>
  adminController.getAllTables(req, res, next)
);

export default router;
