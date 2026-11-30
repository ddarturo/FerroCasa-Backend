import { body, param, validationResult } from 'express-validator';

/**
 * Handler uniforme de errores de express-validator
 */
export const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Datos de entrada inválidos.',
        details: errors.array().map((e) => ({
          field: e.path,
          message: e.msg,
        })),
      },
    });
  }
  next();
};

export const validateLogin = [
  body('identifier')
    .optional()
    .isString()
    .trim()
    .isLength({ min: 3, max: 120 })
    .withMessage('El usuario o correo debe tener entre 3 y 120 caracteres.'),
  body('username')
    .optional()
    .isString()
    .trim()
    .isLength({ min: 3, max: 50 }),
  body('email')
    .optional()
    .isEmail()
    .normalizeEmail()
    .withMessage('Correo electrónico inválido.'),
  body('password')
    .isString()
    .isLength({ min: 4 })
    .withMessage('La contraseña es obligatoria (mínimo 4 caracteres).'),
  body().custom((value) => {
    if (!value.identifier && !value.username && !value.email) {
      throw new Error('Debes enviar email, username o identifier.');
    }
    return true;
  }),
  handleValidationErrors,
];

export const validateRegister = [
  body('username')
    .isString()
    .trim()
    .isLength({ min: 3, max: 50 })
    .matches(/^[a-zA-Z0-9_.-]+$/)
    .withMessage('Username inválido (3-50 caracteres alfanuméricos, _, . o -).'),
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Ingresa un correo electrónico válido.'),
  body('password')
    .isString()
    .isLength({ min: 6, max: 100 })
    .withMessage('La contraseña debe tener al menos 6 caracteres.'),
  body('nombre')
    .optional()
    .isString()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('El nombre debe tener entre 2 y 100 caracteres.'),
  body('cedula')
    .optional()
    .isString()
    .trim()
    .matches(/^\d{10}(\d{3})?$/)
    .withMessage('Cédula o RUC debe tener 10 o 13 dígitos numéricos.'),
  body('telefono')
    .optional()
    .isString()
    .trim()
    .isLength({ min: 7, max: 15 }),
  body('direccion')
    .optional()
    .isString()
    .trim()
    .isLength({ min: 3, max: 200 }),
  handleValidationErrors,
];

export const validateProductId = [
  param('id')
    .isString()
    .trim()
    .isLength({ min: 1, max: 20 })
    .matches(/^[a-zA-Z0-9_-]+$/)
    .withMessage('Identificador de producto inválido.'),
  handleValidationErrors,
];

export const validateProductCreate = [
  body('nombre')
    .isString()
    .trim()
    .isLength({ min: 3, max: 120 })
    .withMessage('El nombre es obligatorio (3-120 caracteres).'),
  body('precio')
    .isFloat({ gt: 0 })
    .withMessage('El precio debe ser un número mayor a 0.'),
  body('stock')
    .isInt({ min: 0 })
    .withMessage('El stock debe ser un entero mayor o igual a 0.'),
  body('codigo')
    .optional()
    .isString()
    .trim()
    .isLength({ min: 3, max: 13 })
    .matches(/^[a-zA-Z0-9-]+$/)
    .withMessage('El código SKU solo admite letras, números y guiones.'),
  body('descripcion')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 2000 }),
  body('imagen')
    .optional({ nullable: true, checkFalsy: true })
    .isURL({ protocols: ['http', 'https'], require_protocol: true })
    .withMessage('La imagen debe ser una URL válida http/https.'),
  body('categoria')
    .optional()
    .isString()
    .trim()
    .isLength({ min: 2, max: 60 }),
  body('marca')
    .optional()
    .isString()
    .trim()
    .isLength({ min: 2, max: 80 }),
  handleValidationErrors,
];

export const validateProductUpdate = [
  ...validateProductId.slice(0, -1),
  body('nombre')
    .optional()
    .isString()
    .trim()
    .isLength({ min: 3, max: 120 })
    .withMessage('El nombre debe tener entre 3 y 120 caracteres.'),
  body('precio')
    .optional()
    .isFloat({ gt: 0 })
    .withMessage('El precio debe ser mayor a 0.'),
  body('stock')
    .optional()
    .isInt({ min: 0 })
    .withMessage('El stock debe ser mayor o igual a 0.'),
  body('imagen')
    .optional({ nullable: true, checkFalsy: true })
    .isURL({ protocols: ['http', 'https'], require_protocol: true })
    .withMessage('URL de imagen inválida.'),
  handleValidationErrors,
];

export const validateOrderCreate = [
  body('items')
    .isArray({ min: 1 })
    .withMessage('El pedido debe contener al menos un producto en el carrito.'),
  body('items.*.productoId')
    .notEmpty()
    .withMessage('Cada ítem debe especificar productoId.'),
  body('items.*.cantidad')
    .isFloat({ gt: 0 })
    .withMessage('La cantidad de cada producto debe ser mayor a 0.'),
  body('tipoEntrega')
    .optional()
    .isIn(['DOMICILIO', 'RETIRO_TIENDA'])
    .withMessage('Tipo de entrega inválido.'),
  body('metodoPago')
    .optional()
    .isIn(['TARJETA', 'TRANSFERENCIA', 'CONTRAENTREGA', 'EFECTIVO'])
    .withMessage('Método de pago inválido.'),
  body('cupon')
    .optional({ nullable: true, checkFalsy: true })
    .isString()
    .trim()
    .isLength({ max: 20 }),
  body('direccion')
    .optional()
    .isString()
    .trim()
    .isLength({ min: 4, max: 200 }),
  handleValidationErrors,
];
