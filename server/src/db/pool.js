const { Pool } = require('pg');
const { env } = require('../config/env');
const { logger } = require('../lib/logger');

const pool = new Pool({
  host: env.PGHOST,
  port: env.PGPORT,
  user: env.PGUSER,
  password: env.PGPASSWORD,
  database: env.PGDATABASE,
  max: env.PG_POOL_MAX,
  idleTimeoutMillis: env.PG_IDLE_TIMEOUT_MS,
  connectionTimeoutMillis: env.PG_CONN_TIMEOUT_MS,
  ssl: env.PG_SSL ? { rejectUnauthorized: false } : false,
});

pool.on('error', (err) => {
  logger.error({ err }, 'Unexpected error on idle PostgreSQL client');
});

/**
 * Run a query using the shared pool. Prefer this for single statements.
 */
async function query(text, params) {
  const start = Date.now();
  const result = await pool.query(text, params);
  logger.debug({ text, duration: Date.now() - start, rows: result.rowCount }, 'executed query');
  return result;
}

/**
 * Run a set of queries inside a single transaction. `fn` receives a client
 * with the same `query(text, params)` signature; commits on success, rolls
 * back on any thrown error.
 */
async function withTransaction(fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn({ query: (text, params) => client.query(text, params) });
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function checkConnection() {
  await pool.query('SELECT 1');
}

module.exports = { pool, query, withTransaction, checkConnection };
