/**
 * Logger básico estructurado para auditoría HTTP y seguridad
 */
export const requestLogger = (req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    const userTag = req.user ? `${req.user.username}(${req.user.role})` : 'anon';
    console.log(
      `[${new Date().toISOString()}] ${req.method} ${req.originalUrl} -> ${res.statusCode} (${duration}ms) [user=${userTag}]`
    );
  });
  next();
};
