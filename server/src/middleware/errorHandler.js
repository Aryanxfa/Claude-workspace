const { ApiError } = require('../utils/ApiError');
const { isProduction } = require('../config/env');

function notFoundHandler(req, res, next) {
  next(ApiError.notFound(`Route ${req.method} ${req.originalUrl} not found`));
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  const statusCode = err instanceof ApiError ? err.statusCode : 500;
  const message = statusCode === 500 && isProduction ? 'Internal server error' : err.message;

  req.log?.error({ err, statusCode }, 'request error');

  res.status(statusCode).json({
    success: false,
    error: {
      message,
      ...(err instanceof ApiError && err.details ? { details: err.details } : {}),
    },
  });
}

module.exports = { notFoundHandler, errorHandler };
