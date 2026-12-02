import { Router } from 'express';
import { body, param } from 'express-validator';
import compraController from '../controllers/compra.controller.js';
import { verifyJWT, requireRole } from '../middleware/auth.middleware.js';
import { handleValidationErrors } from '../middleware/validation.middleware.js';

const router = Router();

router.use(verifyJWT, requireRole('admin'));

const validatePurchaseCreate = [
  body('prvCiRuc').isString().trim().notEmpty().withMessage('Proveedor obligatorio.'),
  body('pleCedula').optional().isString().trim().isLength({ min: 5, max: 10 }),
  body('items').isArray({ min: 1 }).withMessage('Agrega al menos un producto a la orden.'),
  body('items.*.productoId').isString().trim().notEmpty(),
  body('items.*.cantidad').isFloat({ gt: 0, max: 100000 }),
  body('items.*.costoUnitario').optional({ nullable: true }).isFloat({ gte: 0 }),
  handleValidationErrors,
];

const validateReceive = [
  param('id').isInt({ min: 1 }).withMessage('ID de orden de compra inválido.'),
  body('bodCodigo').optional().isString().trim().isLength({ min: 2, max: 4 }),
  handleValidationErrors,
];

router.get('/', (req, res, next) => compraController.list(req, res, next));
router.get('/kardex', (req, res, next) => compraController.kardex(req, res, next));
router.post('/', validatePurchaseCreate, (req, res, next) => compraController.create(req, res, next));
router.post('/:id/recibir', validateReceive, (req, res, next) => compraController.receive(req, res, next));

export default router;
