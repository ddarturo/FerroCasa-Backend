/**
 * Sanitización profunda anti-XSS para entradas JSON y query params.
 * Se excluye explícitamente el campo 'password' para no alterar contraseñas antes de bcrypt.
 */
const SKIP_KEYS = new Set(['password', 'passwordConfirm', 'currentPassword']);

const sanitizeString = (val) => {
  if (typeof val !== 'string') return val;
  return val
    .trim()
    .replace(/<[^>]*>?/gm, '')
    .replace(/javascript:/gi, '')
    .replace(/on\w+\s*=/gi, '');
};

const deepSanitize = (obj) => {
  if (typeof obj === 'string') return sanitizeString(obj);
  if (Array.isArray(obj)) return obj.map(deepSanitize);
  if (obj !== null && typeof obj === 'object') {
    const out = {};
    for (const [key, value] of Object.entries(obj)) {
      out[key] = SKIP_KEYS.has(key) ? value : deepSanitize(value);
    }
    return out;
  }
  return obj;
};

export const sanitizeMiddleware = (req, res, next) => {
  if (req.body && typeof req.body === 'object') {
    req.body = deepSanitize(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    req.query = deepSanitize(req.query);
  }
  next();
};
