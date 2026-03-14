const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const { authMiddleware } = require('../middleware/auth');

// GET /api/profiles/:username
router.get('/:username', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT u.id, u.username, u.avatar_url, u.created_at,
              p.full_name, p.bio, p.location, p.website, p.job_title, p.company,
              p.job_status, p.education, p.skills, p.interests, p.hobbies,
              p.social_links, p.is_public,
              (SELECT COUNT(*) FROM posts WHERE user_id = u.id) AS post_count
       FROM users u LEFT JOIN profiles p ON p.user_id = u.id
       WHERE u.username = $1`,
      [req.params.username]
    );

    if (result.rows.length === 0) return res.status(404).json({ error: 'User not found' });
    const profile = result.rows[0];

    if (!profile.is_public) {
      return res.json({ id: profile.id, username: profile.username, is_public: false });
    }

    res.json(profile);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT /api/profiles/me  — update own profile
router.put('/me', authMiddleware, async (req, res) => {
  const {
    full_name, bio, location, address, website, phone, date_of_birth,
    job_title, company, job_status, education, skills, interests, hobbies,
    social_links, is_public, avatar_url
  } = req.body;

  try {
    // Update avatar in users table if provided
    if (avatar_url !== undefined) {
      await pool.query('UPDATE users SET avatar_url = $1 WHERE id = $2', [avatar_url, req.user.id]);
    }

    const result = await pool.query(
      `UPDATE profiles SET
        full_name = COALESCE($1, full_name),
        bio = COALESCE($2, bio),
        location = COALESCE($3, location),
        address = COALESCE($4, address),
        website = COALESCE($5, website),
        phone = COALESCE($6, phone),
        date_of_birth = COALESCE($7, date_of_birth),
        job_title = COALESCE($8, job_title),
        company = COALESCE($9, company),
        job_status = COALESCE($10, job_status),
        education = COALESCE($11, education),
        skills = COALESCE($12, skills),
        interests = COALESCE($13, interests),
        hobbies = COALESCE($14, hobbies),
        social_links = COALESCE($15, social_links),
        is_public = COALESCE($16, is_public)
       WHERE user_id = $17
       RETURNING *`,
      [full_name, bio, location, address, website, phone, date_of_birth,
       job_title, company, job_status,
       education ? JSON.stringify(education) : null,
       skills, interests, hobbies,
       social_links ? JSON.stringify(social_links) : null,
       is_public, req.user.id]
    );

    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/profiles - list all public profiles (for community discovery)
router.get('/', async (req, res) => {
  const { search, skill, limit = 20, offset = 0 } = req.query;

  try {
    let query = `
      SELECT u.id, u.username, u.avatar_url,
             p.full_name, p.bio, p.location, p.job_title, p.company,
             p.job_status, p.skills, p.interests
      FROM users u LEFT JOIN profiles p ON p.user_id = u.id
      WHERE p.is_public = true
    `;
    const params = [];

    if (search) {
      params.push(`%${search}%`);
      query += ` AND (u.username ILIKE $${params.length} OR p.full_name ILIKE $${params.length} OR p.bio ILIKE $${params.length})`;
    }

    if (skill) {
      params.push(skill);
      query += ` AND $${params.length} = ANY(p.skills)`;
    }

    params.push(limit, offset);
    query += ` ORDER BY u.created_at DESC LIMIT $${params.length - 1} OFFSET $${params.length}`;

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
