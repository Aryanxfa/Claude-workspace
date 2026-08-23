const bcrypt = require('bcryptjs');
const { randomUUID } = require('node:crypto');
const { env } = require('../config/env');
const { ApiError } = require('../utils/ApiError');
const { signAccessToken, signRefreshToken, verifyRefreshToken } = require('../utils/tokens');
const { redis } = require('../lib/redis');
const usersRepository = require('../db/users.repository');

const REFRESH_TOKEN_PREFIX = 'refresh_token';

function refreshTokenKey(userId, jti) {
  return `${REFRESH_TOKEN_PREFIX}:${userId}:${jti}`;
}

async function issueTokenPair(user) {
  const jti = randomUUID();
  const accessToken = signAccessToken({ sub: user.id, email: user.email });
  const refreshToken = signRefreshToken({ sub: user.id, jti });

  // Track valid refresh tokens in Redis so they can be revoked on logout.
  await redis.set(refreshTokenKey(user.id, jti), '1', 'EX', 7 * 24 * 60 * 60);

  return { accessToken, refreshToken };
}

async function login({ email, password }) {
  const user = await usersRepository.findUserByEmail(email);
  if (!user) {
    throw ApiError.unauthorized('Invalid email or password');
  }

  const isMatch = await bcrypt.compare(password, user.password_hash);
  if (!isMatch) {
    throw ApiError.unauthorized('Invalid email or password');
  }

  const tokens = await issueTokenPair(user);
  return { user: { id: user.id, email: user.email }, ...tokens };
}

async function register({ email, password }) {
  const existing = await usersRepository.findUserByEmail(email);
  if (existing) {
    throw ApiError.conflict('An account with this email already exists');
  }

  const passwordHash = await bcrypt.hash(password, env.BCRYPT_SALT_ROUNDS);
  const user = await usersRepository.createUser({ email, passwordHash });

  const tokens = await issueTokenPair(user);
  return { user, ...tokens };
}

async function logout({ accessToken, refreshToken }) {
  if (accessToken) {
    // Blacklist the access token for the remainder of its natural life.
    await redis.set(`blacklist:${accessToken}`, '1', 'EX', 15 * 60);
  }
  if (refreshToken) {
    try {
      const payload = verifyRefreshToken(refreshToken);
      await redis.del(refreshTokenKey(payload.sub, payload.jti));
    } catch {
      // Already invalid/expired — nothing to revoke.
    }
  }
}

async function refresh({ refreshToken }) {
  let payload;
  try {
    payload = verifyRefreshToken(refreshToken);
  } catch {
    throw ApiError.unauthorized('Invalid or expired refresh token');
  }

  const exists = await redis.get(refreshTokenKey(payload.sub, payload.jti));
  if (!exists) {
    throw ApiError.unauthorized('Refresh token has been revoked');
  }

  const user = await usersRepository.findUserById(payload.sub);
  if (!user) {
    throw ApiError.unauthorized('User no longer exists');
  }

  await redis.del(refreshTokenKey(payload.sub, payload.jti));
  const tokens = await issueTokenPair(user);
  return { user, ...tokens };
}

module.exports = { login, register, logout, refresh };
