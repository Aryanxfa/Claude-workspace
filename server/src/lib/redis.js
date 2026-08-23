const Redis = require('ioredis');
const { env } = require('../config/env');
const { logger } = require('./logger');

const redis = new Redis(env.REDIS_URL, {
  maxRetriesPerRequest: 3,
  lazyConnect: false,
});

redis.on('connect', () => logger.info('Redis connected'));
redis.on('error', (err) => logger.error({ err }, 'Redis connection error'));

module.exports = { redis };
