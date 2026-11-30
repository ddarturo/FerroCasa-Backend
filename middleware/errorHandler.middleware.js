/**
 * Middleware Centralizado de Manejo de Errores (OWASP: no exponer stacktrace en producción)
 */
export const errorHandlerMiddleware = (err, req, res, next) => {
  const statusCode = err.status || err.statusCode || 500;
  const isDev = process.env.NODE_ENV === 'development';

  console.error(`[ErrorHandler] ${req.method} ${req.originalUrl} (${statusCode}):`, err.message);

  // Errores de JSON malformado en express.json()
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'INVALID_JSON',
        message: 'El cuerpo JSON de la petición está malformado.',
      },
    });
  }

  // Errores conocidos de Prisma
  if (err.code === 'P2002') {
    return res.status(409).json({
      success: false,
      error: {
        code: 'DUPLICATE_ENTRY',
        message: 'Ya existe un registro con ese identificador o correo único.',
      },
    });
  }

  if (err.code === 'P2000') {
    return res.status(400).json({
      success: false,
      error: {
        code: 'FIELD_TOO_LONG',
        message: 'Uno de los campos enviados excede la longitud máxima permitida.',
      },
    });
  }

  if (err.code === 'P2003') {
    return res.status(400).json({
      success: false,
      error: {
        code: 'FOREIGN_KEY_ERROR',
        message: 'La referencia enviada (categoría, marca, unidad o relación) no existe.',
      },
    });
  }

  if (err.code === 'P2025') {
    return res.status(404).json({
      success: false,
      error: {
        code: 'NOT_FOUND',
        message: 'El recurso solicitado no existe en la base de datos.',
      },
    });
  }

  return res.status(statusCode).json({
    success: false,
    error: {
      code: err.code || 'INTERNAL_SERVER_ERROR',
      message:
        statusCode === 500 && !isDev
          ? 'Ha ocurrido un error interno en el servidor.'
          : err.message || 'Ha ocurrido un error inesperado.',
    },
  });
};
