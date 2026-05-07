export function notFoundHandler(req, res) {
  res.status(404).json({ 
    error: "Ruta no encontrada",
    url_recibida: req.originalUrl 
  });
}

export function errorHandler(error, req, res, next) {
  console.error("[api] error:", error);
  if (res.headersSent) {
    return next(error);
  }

  const statusCode = error.statusCode || 500;
  const message = error.message || "Error interno del servidor";
  return res.status(statusCode).json({ error: message });
}
