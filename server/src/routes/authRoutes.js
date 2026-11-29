const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { getJwtSecret, verifyToken } = require('../middleware/auth');

const router = express.Router();

function formatUserResponse(user) {
  const unit = user.unitId && typeof user.unitId === 'object' ? user.unitId : null;
  return {
    id: user._id,
    username: user.username,
    role: user.role,
    unitId: unit ? unit._id : user.unitId || null,
    unitName: unit ? unit.unitName : null,
    unitCode: unit ? unit.unitCode : null,
  };
}

// POST /api/auth/login
router.post('/login', async (req, res, next) => {
  try {
    const { username, password } = req.body || {};
    if (!username || !password) {
      return res.status(400).json({ message: 'Username and password are required.' });
    }

    const user = await User.findOne({ username: String(username).trim().toLowerCase() }).populate(
      'unitId',
      'unitName unitCode'
    );

    if (!user) {
      return res.status(401).json({ message: 'Invalid username or password.' });
    }

    const isMatch = await user.comparePassword(String(password));
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid username or password.' });
    }

    const token = jwt.sign(
      {
        userId: user._id,
        role: user.role,
        unitId: user.unitId ? user.unitId._id : null,
      },
      getJwtSecret(),
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    return res.json({
      token,
      user: formatUserResponse(user),
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/auth/me
router.get('/me', verifyToken, (req, res) => {
  return res.json({ user: formatUserResponse(req.user) });
});

module.exports = router;
