
import express from 'express';
import db from '../db.js';

const router = express.Router();

// Require students to log in before accessing internships
router.use((req, res, next) => {
  if (!req.session?.userId) {
    return res.status(401).json({
      error: 'Please log in to access internships.'
    });
  }

  next();
});

// GET /api/jobs -> all jobs, newest first (homepage)
router.get('/', async (req, res, next) => {
  try {
    const result = await db.execute(
      'SELECT * FROM jobs ORDER BY createdAt DESC, id DESC'
    );
    res.status(200).json(result.rows);
  } catch (err) {
    next(err);
  }
});

// Search internships by job title or company name
router.get('/:keyword', async (req, res, next) => {
  try {
    const keyword = req.params.keyword.trim();

    const escaped = keyword.replace(
      /[\\%_]/g,
      (char) => '\\' + char
    );

    const result = await db.execute({
      sql: `SELECT * FROM jobs
            WHERE role LIKE ? ESCAPE '\\'
            OR company LIKE ? ESCAPE '\\'
            ORDER BY createdAt DESC, id DESC`,
      args: [`%${escaped}%`, `%${escaped}%`],
    });

    res.status(200).json(result.rows);
  } catch (err) {
    next(err);
  }
});

// POST /api/jobs -> add a new job
router.post('/', async (req, res, next) => {
  try {
    const { company, role, postedBy, deadline, description, applicationLink } =
      req.body;

    if (!company?.trim() || !role?.trim()) {
      return res.status(400).json({ error: 'Company and role are required' });
    }

    const insert = await db.execute({
      sql: `INSERT INTO jobs (company, role, postedBy, deadline, description, applicationLink)
            VALUES (?, ?, ?, ?, ?, ?)`,
      args: [
        company.trim(),
        role.trim(),
        postedBy?.trim() || 'student',
        deadline || null,
        description?.trim() || null,
        applicationLink?.trim() || null,
      ],
    });

    const newJob = await db.execute({
      sql: 'SELECT * FROM jobs WHERE id = ?',
      args: [insert.lastInsertRowid],
    });

    res.status(201).json(newJob.rows[0]);
  } catch (err) {
    next(err);
  }
});

export default router;
