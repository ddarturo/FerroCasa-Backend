import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config();

const rawOrigins = process.env.CORS_ORIGIN || 'http://localhost:5500,http://127.0.0.1:5500';
const allowedOrigins = rawOrigins
  .split(',')
  .map((o) => o.trim())
  .filter((o) => o && o !== '*'); // OWASP: nunca permitir '*'

export const corsMiddleware = cors({
  origin: (origin, callback) => {
    // Permitir peticiones sin cabecera Origin (ej. curl, Postman, pruebas CLI)
    if (!origin) return callback(null, true);

    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    const err = new Error(`Acceso denegado por política CORS para el origen: ${origin}`);
    err.status = 403;
    err.code = 'CORS_FORBIDDEN';
    return callback(err);
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'Accept'],
  credentials: true,
  maxAge: 3600,
});
