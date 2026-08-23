const { Router } = require('express');
const { asyncHandler } = require('../utils/asyncHandler');
const { checkConnection } = require('../db/pool');
const { redis } = require('../lib/redis');

const router = Router();

router.get('/', asyncHandler(async (req, res) => {
  const checks = { postgres: 'down', redis: 'down' };

  try {
    await checkConnection();
    checks.postgres = 'up';
  } catch {
    // left as 'down'
  }

  try {
    await redis.ping();
    checks.redis = 'up';
  } catch {
    // left as 'down'
  }

  const healthy = checks.postgres === 'up' && checks.redis === 'up';
  res.status(healthy ? 200 : 503).json({ success: healthy, data: checks });
}));

module.exports = router;
