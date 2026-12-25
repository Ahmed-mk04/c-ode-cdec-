export function errorHandler(err, req, res, _next) {
  const statusCode = Number.isInteger(err.status) && err.status >= 400 ? err.status : 500;
  const shown = statusCode < 500 || err.expose === true;
  const code =
    (shown && err.code) ||
    (statusCode === 404 ? "NOT_FOUND" : statusCode >= 500 ? "INTERNAL_ERROR" : "BAD_REQUEST");

  if (statusCode >= 500) {
    req.log?.error({ err }, "Request failed");
  } else {
    req.log?.warn({ err }, "Request rejected");
  }

  res.status(statusCode).json({
    error: {
      code,
      message: shown ? err.message || "Request failed" : "Internal Server Error",
      ...(shown && err.fields ? { fields: err.fields } : {}),
    },
    requestId: req.id,
  });
}
