const { ApiError } = require('../utils/ApiError');

/**
 * Validates req.body against a zod schema, replacing it with the parsed
 * (and coerced) value on success.
 */
function validateBody(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      throw ApiError.badRequest('Validation failed', result.error.flatten().fieldErrors);
    }
    req.body = result.data;
    next();
  };
}

module.exports = { validateBody };
