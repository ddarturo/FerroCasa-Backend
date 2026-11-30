/**
 * Rate Limiter ligero en memoria por IP (OWASP A07: protección contra fuerza bruta en Auth)
 */
const buckets = new Map();

export const createRateLimiter = ({
  windowMs = 15 * 60 * 1000,
  max = 30,
  message = 'Demasiados intentos. Por favor, espera unos minutos antes de reintentar.',
} = {}) => {
  return (req, res, next) => {
    const now = Date.now();
    const ip = req.ip || req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown';
    const key = `${ip}:${req.baseUrl || ''}`;

    let entry = buckets.get(key);
    if (!entry || now > entry.resetAt) {
      entry = { count: 0, resetAt: now + windowMs };
      buckets.set(key, entry);
    }

    entry.count += 1;
    res.setHeader('X-RateLimit-Limit', String(max));
    res.setHeader('X-RateLimit-Remaining', String(Math.max(0, max - entry.count)));

    if (entry.count > max) {
      const retryAfterSec = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      return res.status(429).json({
        success: false,
        error: {
          code: 'TOO_MANY_REQUESTS',
          message,
        },
      });
    }

    // Limpieza ocasional para evitar crecimiento ilimitado en memoria
    if (buckets.size > 2000) {
      for (const [k, v] of buckets.entries()) {
        if (now > v.resetAt) buckets.delete(k);
      }
    }

    next();
  };
};
