import express from 'express';
import dotenv from 'dotenv';
import helmet from 'helmet';
import { corsMiddleware } from './middleware/cors.middleware.js';
import { sanitizeMiddleware } from './middleware/sanitize.middleware.js';
import { requestLogger } from './middleware/logger.js';
import { errorHandlerMiddleware } from './middleware/errorHandler.middleware.js';
import apiRoutes from './routes/index.js';
import Database from './models/database/Database.js';

dotenv.config();

const app = express();
const PORT = parseInt(process.env.PORT, 10) || 4000;

// 1. Seguridad HTTP (Helmet + CORS estricto)
app.use(helmet());
app.use(corsMiddleware);

// 2. Parseo defensivo JSON y sanitización anti-XSS
app.use(express.json({ limit: '100kb' }));
app.use(sanitizeMiddleware);
app.use(requestLogger);

// 3. Montar rutas REST MVC (/api/...)
app.use('/api', apiRoutes);

// Ruta informativa
app.get('/', (req, res) => {
  res.status(200).json({
    name: 'FerroCasa E-Commerce API (Reto 2)',
    status: 'ONLINE',
    endpoints: {
      health: '/api/health',
      auth: '/api/auth/login | /api/auth/register',
      productos: '/api/productos',
      pedidos: '/api/pedidos | /api/pedidos/mis-pedidos',
      admin: '/api/admin/tablas',
    },
  });
});

// 4. Manejo 404
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: {
      code: 'ROUTE_NOT_FOUND',
      message: `La ruta '${req.method} ${req.originalUrl}' no existe.`,
    },
  });
});

// 5. Middleware centralizado de errores (al final)
app.use(errorHandlerMiddleware);

const server = app.listen(PORT, () => {
  console.log('=====================================================');
  console.log(`🚀 Servidor FerroCasa API iniciado en http://localhost:${PORT}`);
  console.log(`🔒 CORS Origin permitido: ${process.env.CORS_ORIGIN}`);
  console.log(`📦 Entorno: ${process.env.NODE_ENV || 'development'}`);
  console.log('=====================================================');
});

process.on('SIGTERM', async () => {
  await Database.getInstance().close();
  server.close(() => process.exit(0));
});

export default app;
