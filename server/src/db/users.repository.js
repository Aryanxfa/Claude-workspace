const { query } = require('./pool');

async function findUserByEmail(email) {
  const { rows } = await query('SELECT id, email, password_hash FROM users WHERE email = $1', [email]);
  return rows[0] || null;
}

async function findUserById(id) {
  const { rows } = await query('SELECT id, email FROM users WHERE id = $1', [id]);
  return rows[0] || null;
}

async function createUser({ email, passwordHash }) {
  const { rows } = await query(
    'INSERT INTO users (email, password_hash) VALUES ($1, $2) RETURNING id, email',
    [email, passwordHash],
  );
  return rows[0];
}

module.exports = { findUserByEmail, findUserById, createUser };
