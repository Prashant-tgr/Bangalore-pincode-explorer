const express = require('express');
const db = require('../db');

const router = express.Router();

function rowToJson(row) {
  return {
    code: row.code,
    areas: JSON.parse(row.areas),
    zone: row.zone,
    favorite: !!row.favorite,
  };
}

// GET /api/zones -> list of zones with counts
router.get('/zones', (req, res) => {
  const rows = db
    .prepare('SELECT zone, COUNT(*) AS count FROM pincodes GROUP BY zone ORDER BY zone')
    .all();
  res.json(rows);
});

// GET /api/pincodes?search=&zone=&favoritesOnly=true -> filtered list
router.get('/pincodes', (req, res) => {
  const { search = '', zone = '', favoritesOnly = '' } = req.query;

  let sql = `
    SELECT p.code, p.areas, p.zone, (f.code IS NOT NULL) AS favorite
    FROM pincodes p
    LEFT JOIN favorites f ON f.code = p.code
    WHERE 1 = 1
  `;
  const params = [];

  if (zone && zone !== 'all') {
    sql += ' AND p.zone = ?';
    params.push(zone);
  }

  if (search) {
    sql += ' AND (p.code LIKE ? OR p.areas LIKE ?)';
    const like = `%${search}%`;
    params.push(like, like);
  }

  if (favoritesOnly === 'true') {
    sql += ' AND f.code IS NOT NULL';
  }

  sql += ' ORDER BY p.code ASC';

  const rows = db.prepare(sql).all(...params);
  res.json(rows.map(rowToJson));
});

// GET /api/pincodes/:code -> single lookup
router.get('/pincodes/:code', (req, res) => {
  const row = db
    .prepare(
      `SELECT p.code, p.areas, p.zone, (f.code IS NOT NULL) AS favorite
       FROM pincodes p
       LEFT JOIN favorites f ON f.code = p.code
       WHERE p.code = ?`
    )
    .get(req.params.code);

  if (!row) return res.status(404).json({ error: 'Pincode not found' });
  res.json(rowToJson(row));
});

// POST /api/favorites/:code -> mark as favorite
router.post('/favorites/:code', (req, res) => {
  const exists = db.prepare('SELECT 1 FROM pincodes WHERE code = ?').get(req.params.code);
  if (!exists) return res.status(404).json({ error: 'Pincode not found' });

  db.prepare('INSERT OR IGNORE INTO favorites (code) VALUES (?)').run(req.params.code);
  res.status(201).json({ code: req.params.code, favorite: true });
});

// DELETE /api/favorites/:code -> unmark favorite
router.delete('/favorites/:code', (req, res) => {
  db.prepare('DELETE FROM favorites WHERE code = ?').run(req.params.code);
  res.json({ code: req.params.code, favorite: false });
});

module.exports = router;
