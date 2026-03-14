const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const { authMiddleware, optionalAuth } = require('../middleware/auth');

// GET /api/posts - list posts
router.get('/', optionalAuth, async (req, res) => {
  const { category, tag, search, sort = 'newest', limit = 20, offset = 0 } = req.query;

  try {
    let query = `
      SELECT p.id, p.title, p.body, p.category, p.tags, p.upvotes, p.views,
             p.is_solved, p.is_pinned, p.created_at,
             u.id AS author_id, u.username AS author_username, u.avatar_url AS author_avatar,
             pr.full_name AS author_name, pr.job_title AS author_job,
             (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id) AS comment_count
      FROM posts p
      JOIN users u ON u.id = p.user_id
      LEFT JOIN profiles pr ON pr.user_id = p.user_id
      WHERE 1=1
    `;
    const params = [];

    if (category && category !== 'all') {
      params.push(category);
      query += ` AND p.category = $${params.length}`;
    }
    if (tag) {
      params.push(tag);
      query += ` AND $${params.length} = ANY(p.tags)`;
    }
    if (search) {
      params.push(`%${search}%`);
      query += ` AND (p.title ILIKE $${params.length} OR p.body ILIKE $${params.length})`;
    }

    const orderMap = {
      newest: 'p.is_pinned DESC, p.created_at DESC',
      oldest: 'p.is_pinned DESC, p.created_at ASC',
      top: 'p.is_pinned DESC, p.upvotes DESC',
      unsolved: 'p.is_pinned DESC, p.is_solved ASC, p.created_at DESC'
    };
    query += ` ORDER BY ${orderMap[sort] || orderMap.newest}`;

    params.push(limit, offset);
    query += ` LIMIT $${params.length - 1} OFFSET $${params.length}`;

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/posts/:id - single post
router.get('/:id', optionalAuth, async (req, res) => {
  try {
    // Increment views
    await pool.query('UPDATE posts SET views = views + 1 WHERE id = $1', [req.params.id]);

    const result = await pool.query(
      `SELECT p.*, u.username AS author_username, u.avatar_url AS author_avatar,
              pr.full_name AS author_name, pr.job_title AS author_job
       FROM posts p
       JOIN users u ON u.id = p.user_id
       LEFT JOIN profiles pr ON pr.user_id = p.user_id
       WHERE p.id = $1`,
      [req.params.id]
    );

    if (result.rows.length === 0) return res.status(404).json({ error: 'Post not found' });

    // Get comments with author info
    const comments = await pool.query(
      `SELECT c.*, u.username AS author_username, u.avatar_url AS author_avatar,
              pr.full_name AS author_name
       FROM comments c
       JOIN users u ON u.id = c.user_id
       LEFT JOIN profiles pr ON pr.user_id = c.user_id
       WHERE c.post_id = $1
       ORDER BY c.is_accepted DESC, c.upvotes DESC, c.created_at ASC`,
      [req.params.id]
    );

    // Get user's vote if authenticated
    let userVote = null;
    if (req.user) {
      const vote = await pool.query(
        'SELECT vote_type FROM votes WHERE user_id = $1 AND target_type = $2 AND target_id = $3',
        [req.user.id, 'post', req.params.id]
      );
      if (vote.rows.length > 0) userVote = vote.rows[0].vote_type;
    }

    res.json({ ...result.rows[0], comments: comments.rows, userVote });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/posts - create post
router.post('/', authMiddleware, async (req, res) => {
  const { title, body, category = 'general', tags = [] } = req.body;

  if (!title?.trim() || !body?.trim()) {
    return res.status(400).json({ error: 'Title and body are required' });
  }

  try {
    const result = await pool.query(
      `INSERT INTO posts (user_id, title, body, category, tags)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [req.user.id, title.trim(), body.trim(), category, tags]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT /api/posts/:id - edit post
router.put('/:id', authMiddleware, async (req, res) => {
  const { title, body, category, tags, is_solved } = req.body;

  try {
    const check = await pool.query('SELECT user_id FROM posts WHERE id = $1', [req.params.id]);
    if (check.rows.length === 0) return res.status(404).json({ error: 'Post not found' });
    if (check.rows[0].user_id !== req.user.id) return res.status(403).json({ error: 'Not authorized' });

    const result = await pool.query(
      `UPDATE posts SET
        title = COALESCE($1, title),
        body = COALESCE($2, body),
        category = COALESCE($3, category),
        tags = COALESCE($4, tags),
        is_solved = COALESCE($5, is_solved)
       WHERE id = $6 RETURNING *`,
      [title, body, category, tags, is_solved, req.params.id]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/posts/:id
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const check = await pool.query('SELECT user_id FROM posts WHERE id = $1', [req.params.id]);
    if (check.rows.length === 0) return res.status(404).json({ error: 'Post not found' });
    if (check.rows[0].user_id !== req.user.id) return res.status(403).json({ error: 'Not authorized' });

    await pool.query('DELETE FROM posts WHERE id = $1', [req.params.id]);
    res.json({ message: 'Post deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/posts/:id/vote
router.post('/:id/vote', authMiddleware, async (req, res) => {
  const { vote_type } = req.body; // 1 or -1

  try {
    const existing = await pool.query(
      'SELECT id, vote_type FROM votes WHERE user_id = $1 AND target_type = $2 AND target_id = $3',
      [req.user.id, 'post', req.params.id]
    );

    if (existing.rows.length > 0) {
      if (existing.rows[0].vote_type === vote_type) {
        // Remove vote (toggle off)
        await pool.query('DELETE FROM votes WHERE id = $1', [existing.rows[0].id]);
        await pool.query('UPDATE posts SET upvotes = upvotes - $1 WHERE id = $2', [vote_type, req.params.id]);
      } else {
        // Change vote
        await pool.query('UPDATE votes SET vote_type = $1 WHERE id = $2', [vote_type, existing.rows[0].id]);
        await pool.query('UPDATE posts SET upvotes = upvotes + $1 WHERE id = $2', [vote_type * 2, req.params.id]);
      }
    } else {
      await pool.query(
        'INSERT INTO votes (user_id, target_type, target_id, vote_type) VALUES ($1, $2, $3, $4)',
        [req.user.id, 'post', req.params.id, vote_type]
      );
      await pool.query('UPDATE posts SET upvotes = upvotes + $1 WHERE id = $2', [vote_type, req.params.id]);
    }

    const updated = await pool.query('SELECT upvotes FROM posts WHERE id = $1', [req.params.id]);
    res.json({ upvotes: updated.rows[0].upvotes });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/posts/:id/comments
router.post('/:id/comments', authMiddleware, async (req, res) => {
  const { body, parent_id } = req.body;
  if (!body?.trim()) return res.status(400).json({ error: 'Comment body required' });

  try {
    const result = await pool.query(
      `INSERT INTO comments (post_id, user_id, body, parent_id)
       VALUES ($1, $2, $3, $4)
       RETURNING *, (SELECT username FROM users WHERE id = $2) AS author_username`,
      [req.params.id, req.user.id, body.trim(), parent_id || null]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT /api/posts/:id/comments/:commentId/accept - mark as solution
router.put('/:id/comments/:commentId/accept', authMiddleware, async (req, res) => {
  try {
    const post = await pool.query('SELECT user_id FROM posts WHERE id = $1', [req.params.id]);
    if (post.rows[0]?.user_id !== req.user.id) return res.status(403).json({ error: 'Not authorized' });

    await pool.query('UPDATE comments SET is_accepted = false WHERE post_id = $1', [req.params.id]);
    await pool.query('UPDATE comments SET is_accepted = true WHERE id = $1', [req.params.commentId]);
    await pool.query('UPDATE posts SET is_solved = true WHERE id = $1', [req.params.id]);

    res.json({ message: 'Solution accepted' });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
