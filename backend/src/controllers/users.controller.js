const pool = require('../config/db');

async function listUsers(_req, res, next) {
  try {
    const result = await pool.query(
      'SELECT id, username, email, full_name, created_at FROM users ORDER BY id ASC'
    );
    res.json({ data: result.rows });
  } catch (err) {
    next(err);
  }
}

async function createUser(req, res, next) {
  try {
    const username = String(req.body.username || '').trim().toLowerCase();
    const email = String(req.body.email || '').trim().toLowerCase();
    const fullName = String(req.body.full_name || '').trim();

    if (!username || !email || !fullName) {
      return res.status(400).json({
        error: 'Los campos username, email y full_name son obligatorios.',
      });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'El correo electrónico no es válido.' });
    }

    const result = await pool.query(
      `INSERT INTO users (username, email, full_name)
       VALUES ($1, $2, $3)
       RETURNING id, username, email, full_name, created_at`,
      [username, email, fullName]
    );

    res.status(201).json({ data: result.rows[0] });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({
        error: 'Ya existe un usuario registrado con ese username o correo.',
      });
    }
    next(err);
  }
}

module.exports = { listUsers, createUser };
