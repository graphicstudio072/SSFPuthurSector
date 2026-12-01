const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const {
  getJwtSecret,
  verifyToken,
  blockUnitAdminMutations,
  isSectorAdmin,
} = require('../middleware/auth');

const router = express.Router();

function formatUserResponse(user) {
  const unit = user.unitId && typeof user.unitId === 'object' ? user.unitId : null;
  const member =
    user.secretariatMemberId && typeof user.secretariatMemberId === 'object'
      ? user.secretariatMemberId
      : null;
  return {
    id: user._id,
    username: user.username,
    role: user.role,
    unitId: unit ? unit._id : user.unitId || null,
    unitName: unit ? unit.unitName : null,
    unitCode: unit ? unit.unitCode : null,
    secretariatMemberId: member ? member._id : user.secretariatMemberId || null,
    fullName: member ? member.fullName : null,
    designation: member ? member.designation : null,
    phone: member ? member.phone : null,
  };
}

function signToken(user) {
  return jwt.sign(
    {
      userId: user._id,
      role: user.role,
      unitId: user.unitId ? user.unitId._id || user.unitId : null,
      secretariatMemberId: user.secretariatMemberId
        ? user.secretariatMemberId._id || user.secretariatMemberId
        : null,
    },
    getJwtSecret(),
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

// POST /api/auth/login
router.post('/login', async (req, res, next) => {
  try {
    const { username, password } = req.body || {};
    if (!username || !password) {
      return res.status(400).json({ message: 'Username and password are required.' });
    }

    const user = await User.findOne({ username: String(username).trim().toLowerCase() })
      .populate('unitId', 'unitName unitCode')
      .populate('secretariatMemberId', 'fullName designation phone');

    if (!user) {
      return res.status(401).json({ message: 'Invalid username or password.' });
    }

    const isMatch = await user.comparePassword(String(password));
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid username or password.' });
    }

    const token = signToken(user);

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

// PUT /api/auth/credentials - Change Sector Admin username and/or password
router.put(
  '/credentials',
  verifyToken,
  blockUnitAdminMutations,
  isSectorAdmin,
  async (req, res, next) => {
    try {
      const { currentPassword, newUsername, newPassword } = req.body || {};

      if (!currentPassword) {
        return res.status(400).json({ message: 'Current password is required for verification.' });
      }

      const user = await User.findById(req.user._id);
      if (!user) {
        return res.status(404).json({ message: 'User account not found.' });
      }

      const isValid = await user.comparePassword(String(currentPassword));
      if (!isValid) {
        return res.status(401).json({ message: 'Current password is incorrect.' });
      }

      const cleanNewUsername = newUsername ? String(newUsername).trim().toLowerCase() : '';
      const hasUsernameChange = cleanNewUsername && cleanNewUsername !== user.username;
      const hasPasswordChange = Boolean(newPassword && String(newPassword).length > 0);

      if (!hasUsernameChange && !hasPasswordChange) {
        return res.status(400).json({
          message: 'Please provide a new username or a new password to update.',
        });
      }

      if (hasUsernameChange) {
        if (cleanNewUsername.length < 3) {
          return res.status(400).json({ message: 'Username must be at least 3 characters.' });
        }
        const duplicate = await User.findOne({
          username: cleanNewUsername,
          _id: { $ne: user._id },
        });
        if (duplicate) {
          return res.status(409).json({ message: `Username "${cleanNewUsername}" is already taken.` });
        }
        user.username = cleanNewUsername;
      }

      if (hasPasswordChange) {
        if (String(newPassword).length < 4) {
          return res.status(400).json({ message: 'New password must be at least 4 characters.' });
        }
        user.password = String(newPassword);
      }

      await user.save();

      const updatedUser = await User.findById(user._id)
        .select('-password')
        .populate('unitId', 'unitName unitCode');

      const token = signToken(updatedUser);

      return res.json({
        message: 'Portal credentials updated successfully.',
        token,
        user: formatUserResponse(updatedUser),
      });
    } catch (err) {
      next(err);
    }
  }
);

module.exports = router;
