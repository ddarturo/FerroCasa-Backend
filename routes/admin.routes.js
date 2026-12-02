import { Router } from 'express';
import adminController from '../controllers/admin.controller.js';
import { verifyJWT, requireRole } from '../middleware/auth.middleware.js';

const router = Router();

router.use(verifyJWT, requireRole('admin'));

// Visor resumen de tablas principales
router.get('/tablas', (req, res, next) => adminController.getAllTables(req, res, next));

// Catálogo maestro y CRUD genérico para las 35 tablas de ferrocasa_sis_fact_inv.sql
router.get('/schema', (req, res, next) => adminController.getSchema(req, res, next));
router.get('/entities/:entity', (req, res, next) => adminController.listEntity(req, res, next));
router.post('/entities/:entity', (req, res, next) => adminController.createEntity(req, res, next));
router.put('/entities/:entity/:id', (req, res, next) => adminController.updateEntity(req, res, next));
router.delete('/entities/:entity/:id', (req, res, next) => adminController.deleteEntity(req, res, next));

export default router;
