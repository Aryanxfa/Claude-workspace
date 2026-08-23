const { env } = require('./config/env');
const { logger } = require('./lib/logger');
const { app } = require('./app');
const { pool } = require('./db/pool');
const { redis } = require('./lib/redis');

const server = app.listen(env.PORT, () => {
  logger.info(`Server listening on port ${env.PORT} (${env.NODE_ENV})`);
});

let shuttingDown = false;

async function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;

  logger.info(`Received ${signal}, shutting down gracefully`);

  server.close(async (err) => {
    if (err) {
      logger.error({ err }, 'Error while closing HTTP server');
    }

    try {
      await pool.end();
      logger.info('PostgreSQL pool closed');
    } catch (poolErr) {
      logger.error({ err: poolErr }, 'Error closing PostgreSQL pool');
    }

    try {
      await redis.quit();
      logger.info('Redis connection closed');
    } catch (redisErr) {
      logger.error({ err: redisErr }, 'Error closing Redis connection');
    }

    process.exit(err ? 1 : 0);
  });

  // Force-exit if graceful shutdown hangs.
  setTimeout(() => {
    logger.error('Forcing shutdown after timeout');
    process.exit(1);
  }, 10000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

process.on('unhandledRejection', (reason) => {
  logger.error({ err: reason }, 'Unhandled promise rejection');
});

process.on('uncaughtException', (err) => {
  logger.fatal({ err }, 'Uncaught exception');
  process.exit(1);
});
