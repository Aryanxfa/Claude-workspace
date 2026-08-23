const { ApiError } = require('../utils/ApiError');
const { asyncHandler } = require('../utils/asyncHandler');
const { verifyAccessToken } = require('../utils/tokens');
const { redis } = require('../lib/redis');

function extractBearerToken(req) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  return header.slice('Bearer '.length).trim();
}

/**
 * Requires a valid, non-blacklisted JWT access token. Populates req.user.
 */
const requireAuth = asyncHandler(async (req, res, next) => {
  const token = extractBearerToken(req);
  if (!token) {
    throw ApiError.unauthorized('Missing or malformed Authorization header');
  }

  let payload;
  try {
    payload = verifyAccessToken(token);
  } catch (err) {
    throw ApiError.unauthorized('Invalid or expired token');
  }

  const isBlacklisted = await redis.get(`blacklist:${token}`);
  if (isBlacklisted) {
    throw ApiError.unauthorized('Token has been revoked');
  }

  req.user = { id: payload.sub, email: payload.email };
  req.token = token;
  next();
});

module.exports = { requireAuth };
