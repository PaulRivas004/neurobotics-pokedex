const pool = require('../config/db');

const VALID_SEARCH_TYPES = new Set(['pokemon_name', 'pokemon_type', 'ability_id']);

function parsePagination(query) {
  const page = Math.max(1, Number.parseInt(String(query.page || '1'), 10) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(String(query.limit || '12'), 10) || 12));
  return { page, limit, offset: (page - 1) * limit };
}

function mapHistoryRow(row) {
  return {
    id: row.id,
    search_term: row.search_term,
    search_type: row.search_type,
    found: row.found,
    searched_at: row.searched_at,
    user: {
      id: row.user_id,
      username: row.username,
      email: row.email,
      full_name: row.full_name,
    },
  };
}

async function getGlobalHistory(req, res, next) {
  try {
    const { page, limit, offset } = parsePagination(req.query);
    const term = String(req.query.term || '').trim();

    const whereClause = term ? 'WHERE h.search_term ILIKE $1' : '';
    const countParams = term ? [`%${term}%`] : [];
    const dataParams = term ? [`%${term}%`, limit, offset] : [limit, offset];
    const limitIdx = term ? '$2' : '$1';
    const offsetIdx = term ? '$3' : '$2';

    const countResult = await pool.query(
      `SELECT COUNT(*)::int AS total FROM search_history h ${whereClause}`,
      countParams
    );

    const total = countResult.rows[0].total;
    const totalPages = Math.max(1, Math.ceil(total / limit));

    const dataResult = await pool.query(
      `SELECT h.id, h.search_term, h.search_type, h.found, h.searched_at,
              u.id AS user_id, u.username, u.email, u.full_name
       FROM search_history h
       INNER JOIN users u ON u.id = h.user_id
       ${whereClause}
       ORDER BY h.searched_at DESC, h.id DESC
       LIMIT ${limitIdx} OFFSET ${offsetIdx}`,
      dataParams
    );

    res.json({
      data: dataResult.rows.map(mapHistoryRow),
      pagination: { page, limit, total, totalPages },
    });
  } catch (err) {
    next(err);
  }
}

async function getHistoryByUser(req, res, next) {
  try {
    const identifier = String(req.params.identifier || '').trim();
    if (!identifier) {
      return res.status(400).json({ error: 'Debes indicar un ID, username o correo.' });
    }

    const { page, limit, offset } = parsePagination(req.query);
    const isNumericId = /^\d+$/.test(identifier);

    const userResult = isNumericId
      ? await pool.query(
          'SELECT id, username, email, full_name, created_at FROM users WHERE id = $1',
          [Number(identifier)]
        )
      : await pool.query(
          `SELECT id, username, email, full_name, created_at
           FROM users
           WHERE LOWER(username) = LOWER($1) OR LOWER(email) = LOWER($1)`,
          [identifier]
        );

    if (userResult.rowCount === 0) {
      return res.status(404).json({
        error: `No se encontró ningún usuario para "${identifier}".`,
      });
    }

    const user = userResult.rows[0];

    const countResult = await pool.query(
      'SELECT COUNT(*)::int AS total FROM search_history WHERE user_id = $1',
      [user.id]
    );
    const total = countResult.rows[0].total;
    const totalPages = Math.max(1, Math.ceil(total / limit));

    const dataResult = await pool.query(
      `SELECT h.id, h.search_term, h.search_type, h.found, h.searched_at,
              u.id AS user_id, u.username, u.email, u.full_name
       FROM search_history h
       INNER JOIN users u ON u.id = h.user_id
       WHERE h.user_id = $1
       ORDER BY h.searched_at DESC, h.id DESC
       LIMIT $2 OFFSET $3`,
      [user.id, limit, offset]
    );

    res.json({
      user,
      data: dataResult.rows.map(mapHistoryRow),
      pagination: { page, limit, total, totalPages },
    });
  } catch (err) {
    next(err);
  }
}

async function createHistoryEntry(req, res, next) {
  try {
    const userId = Number(req.body.userId);
    const searchTerm = String(req.body.searchTerm || '').trim().toLowerCase();
    const searchType = String(req.body.searchType || '').trim();
    const found = Boolean(req.body.found);

    if (!Number.isInteger(userId) || userId <= 0) {
      return res.status(400).json({ error: 'userId debe ser un entero positivo.' });
    }
    if (!searchTerm || searchTerm.length > 100) {
      return res.status(400).json({ error: 'searchTerm debe tener entre 1 y 100 caracteres.' });
    }
    if (!VALID_SEARCH_TYPES.has(searchType)) {
      return res.status(400).json({
        error: 'searchType debe ser pokemon_name, pokemon_type o ability_id.',
      });
    }

    const insertResult = await pool.query(
      `INSERT INTO search_history (user_id, search_term, search_type, found)
       VALUES ($1, $2, $3, $4)
       RETURNING id, user_id, search_term, search_type, found, searched_at`,
      [userId, searchTerm, searchType, found]
    );

    const entry = insertResult.rows[0];
    const userResult = await pool.query(
      'SELECT id, username, email, full_name FROM users WHERE id = $1',
      [userId]
    );

    res.status(201).json({
      data: {
        id: entry.id,
        search_term: entry.search_term,
        search_type: entry.search_type,
        found: entry.found,
        searched_at: entry.searched_at,
        user: userResult.rows[0],
      },
    });
  } catch (err) {
    if (err.code === '23503') {
      return res.status(404).json({ error: 'El usuario indicado no existe.' });
    }
    next(err);
  }
}

module.exports = { getGlobalHistory, getHistoryByUser, createHistoryEntry };
