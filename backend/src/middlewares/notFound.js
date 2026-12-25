export function notFound(req, _res, next) {
  const error = new Error(`Not found - ${req.originalUrl}`);
  error.status = 404;
  error.code = "NOT_FOUND";
  next(error);
}
