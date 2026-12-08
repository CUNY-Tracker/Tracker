import express from 'express';
import db from '../db.js';
import requireAuth from '../middleware/requireAuth.js';

const router = express.Router();

// Require a valid AWS Cognito login
router.use(requireAuth);

const isPoster = (req) => req.user.groups.includes('Poster');
const isAdmin = (req) => req.user.groups.includes('Admin');

// Maximum length for each internship field
const LIMITS = {
  company: 100,
  role: 150,
  postedBy: 100,
  description: 5000,
  applicationLink: 2048,
};

// Get today's date in New York
const getToday = () => {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());

  const year = parts.find((part) => part.type === 'year').value;
  const month = parts.find((part) => part.type === 'month').value;
  const day = parts.find((part) => part.type === 'day').value;

  return `${year}-${month}-${day}`;
};

// Check if the application link is valid
const isValidUrl = (value) => {
  try {
    const url = new URL(value);

    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
};

// Check if the deadline is a valid calendar date
const isValidDate = (value) => {
  if (
    typeof value !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value)
  ) {
    return false;
  }

  const date = new Date(`${value}T00:00:00Z`);

  if (Number.isNaN(date.getTime())) {
    return false;
  }

  return date.toISOString().slice(0, 10) === value;
};

// Validate internship data before saving
const validateJob = (body, existingJob = null) => {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return 'Invalid internship information';
  }

  const {
    company,
    role,
    postedBy,
    deadline,
    description,
    applicationLink,
  } = body;

  // Check required fields
  if (
    typeof company !== 'string' ||
    !company.trim() ||
    typeof role !== 'string' ||
    !role.trim()
  ) {
    return 'Company and role are required';
  }

  // Check field types and character limits
  const fields = [
    ['Company name', company, LIMITS.company],
    ['Job title', role, LIMITS.role],
    ['Poster name', postedBy, LIMITS.postedBy],
    ['Job description', description, LIMITS.description],
    ['Application link', applicationLink, LIMITS.applicationLink],
  ];

  for (const [label, value, limit] of fields) {
    if (value === undefined || value === null) {
      continue;
    }

    if (typeof value !== 'string') {
      return `${label} must be a string`;
    }

    if (value.length > limit) {
      return `${label} cannot exceed ${limit} characters`;
    }
  }

  // Validate the application link
  if (
    typeof applicationLink === 'string' &&
    applicationLink.trim() &&
    !isValidUrl(applicationLink.trim())
  ) {
    return 'Please enter a valid HTTP or HTTPS URL';
  }

  // Validate the application deadline
  if (
    deadline !== undefined &&
    deadline !== null &&
    deadline !== ''
  ) {
    if (!isValidDate(deadline)) {
      return 'Application deadline must be a valid YYYY-MM-DD date';
    }

    const originalDeadline = existingJob?.deadline
      ? String(existingJob.deadline).slice(0, 10)
      : '';

    // Allow an existing expired deadline if it has not changed
    const isUnchangedDeadline =
      existingJob !== null && deadline === originalDeadline;

    if (deadline < getToday() && !isUnchangedDeadline) {
      return 'Application deadline cannot be in the past';
    }
  }

  return null;
};

// GET /api/jobs -> all jobs, newest first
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

// GET /api/jobs/mine -> internships created by this Poster
router.get('/mine', async (req, res, next) => {
  try {
    if (!isPoster(req)) {
      return res.status(403).json({
        error: 'Only Poster accounts can access My Listings',
      });
    }

    const result = await db.execute({
      sql: `SELECT * FROM jobs
            WHERE ownerId = ?
            ORDER BY createdAt DESC, id DESC`,
      args: [req.user.id],
    });

    res.status(200).json(result.rows);
  } catch (err) {
    next(err);
  }
});

// GET /api/jobs/admin/all -> Admin views all internships
router.get('/admin/all', async (req, res, next) => {
  try {
    if (!isAdmin(req)) {
      return res.status(403).json({
        error: 'Admin access required',
      });
    }

    const result = await db.execute(
      'SELECT * FROM jobs ORDER BY createdAt DESC, id DESC'
    );

    res.status(200).json(result.rows);
  } catch (err) {
    next(err);
  }
});

// DELETE /api/jobs/admin/:id -> Admin removes any internship
router.delete('/admin/:id', async (req, res, next) => {
  try {
    if (!isAdmin(req)) {
      return res.status(403).json({
        error: 'Admin access required',
      });
    }

    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
      return res.status(400).json({
        error: 'Invalid internship ID',
      });
    }

    const result = await db.execute({
      sql: 'DELETE FROM jobs WHERE id = ?',
      args: [id],
    });

    if (result.rowsAffected === 0) {
      return res.status(404).json({
        error: 'Internship not found',
      });
    }

    res.status(200).json({
      message: 'Internship removed by Admin',
    });
  } catch (err) {
    next(err);
  }
});

// Search internships by job title or company name
router.get('/:keyword', async (req, res, next) => {
  try {
    const keyword = req.params.keyword.trim();

    if (!keyword) {
      return res.status(200).json([]);
    }

    const words = keyword.toLowerCase().split(/\s+/);

    const conditions = words.map(
      () =>
        "(LOWER(role) LIKE ? ESCAPE '!' OR LOWER(company) LIKE ? ESCAPE '!')"
    );

    const args = words.flatMap((word) => {
      const escaped = word.replace(
        /[!%_]/g,
        (char) => '!' + char
      );

      return [`%${escaped}%`, `%${escaped}%`];
    });

    const result = await db.execute({
      sql: `SELECT * FROM jobs
            WHERE ${conditions.join(' AND ')}
            ORDER BY createdAt DESC, id DESC`,
      args,
    });

    res.status(200).json(result.rows);
  } catch (err) {
    next(err);
  }
});

// POST /api/jobs -> only Posters can create internships
router.post('/', async (req, res, next) => {
  try {
    if (!isPoster(req)) {
      return res.status(403).json({
        error: 'Only Poster accounts can create internship listings',
      });
    }

    // Validate the internship before inserting it
    const validationError = validateJob(req.body);

    if (validationError) {
      return res.status(400).json({
        error: validationError,
      });
    }

    const {
      company,
      role,
      postedBy,
      deadline,
      description,
      applicationLink,
    } = req.body;

    // Owner comes from Cognito, never from the frontend
    const ownerId = req.user.id;

    const insert = await db.execute({
      sql: `INSERT INTO jobs
            (company, role, postedBy, deadline, description,
             applicationLink, ownerId)
            VALUES (?, ?, ?, ?, ?, ?, ?)`,
      args: [
        company.trim(),
        role.trim(),
        typeof postedBy === 'string' && postedBy.trim()
          ? postedBy.trim()
          : 'student',
        deadline || null,
        typeof description === 'string'
          ? description.trim()
          : null,
        typeof applicationLink === 'string'
          ? applicationLink.trim()
          : null,
        ownerId,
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

// PUT /api/jobs/:id -> edit an internship owned by this Poster
router.put('/:id', async (req, res, next) => {
  try {
    if (!isPoster(req)) {
      return res.status(403).json({
        error: 'Only Poster accounts can edit internships',
      });
    }

    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
      return res.status(400).json({
        error: 'Invalid internship ID',
      });
    }

    const existing = await db.execute({
      sql: 'SELECT * FROM jobs WHERE id = ?',
      args: [id],
    });

    if (existing.rows.length === 0) {
      return res.status(404).json({
        error: 'Internship not found',
      });
    }

    if (existing.rows[0].ownerId !== req.user.id) {
      return res.status(403).json({
        error: 'You can only edit your own internships',
      });
    }

    // Validate the updated internship using its original data
    const validationError = validateJob(
      req.body,
      existing.rows[0]
    );

    if (validationError) {
      return res.status(400).json({
        error: validationError,
      });
    }

    const {
      company,
      role,
      postedBy,
      deadline,
      description,
      applicationLink,
    } = req.body;

    await db.execute({
      sql: `UPDATE jobs
            SET company = ?, role = ?, postedBy = ?,
                deadline = ?, description = ?, applicationLink = ?
            WHERE id = ? AND ownerId = ?`,
      args: [
        company.trim(),
        role.trim(),
        typeof postedBy === 'string' && postedBy.trim()
          ? postedBy.trim()
          : existing.rows[0].postedBy,
        deadline || null,
        typeof description === 'string'
          ? description.trim()
          : null,
        typeof applicationLink === 'string'
          ? applicationLink.trim()
          : null,
        id,
        req.user.id,
      ],
    });

    const updated = await db.execute({
      sql: 'SELECT * FROM jobs WHERE id = ? AND ownerId = ?',
      args: [id, req.user.id],
    });

    if (updated.rows.length === 0) {
      return res.status(404).json({
        error: 'Internship no longer available',
      });
    }

    res.status(200).json(updated.rows[0]);
  } catch (err) {
    next(err);
  }
});

// DELETE /api/jobs/:id -> delete an internship owned by this Poster
router.delete('/:id', async (req, res, next) => {
  try {
    if (!isPoster(req)) {
      return res.status(403).json({
        error: 'Only Poster accounts can delete internships',
      });
    }

    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
      return res.status(400).json({
        error: 'Invalid internship ID',
      });
    }

    const existing = await db.execute({
      sql: 'SELECT * FROM jobs WHERE id = ?',
      args: [id],
    });

    if (existing.rows.length === 0) {
      return res.status(404).json({
        error: 'Internship not found',
      });
    }

    if (existing.rows[0].ownerId !== req.user.id) {
      return res.status(403).json({
        error: 'You can only delete your own internships',
      });
    }

    const result = await db.execute({
      sql: 'DELETE FROM jobs WHERE id = ? AND ownerId = ?',
      args: [id, req.user.id],
    });

    if (result.rowsAffected === 0) {
      return res.status(404).json({
        error: 'Internship no longer available',
      });
    }

    res.status(200).json({
      message: 'Internship deleted successfully',
    });
  } catch (err) {
    next(err);
  }
});

export default router;