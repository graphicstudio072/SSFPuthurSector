const jwt = require('jsonwebtoken');
const User = require('../models/User');

function getJwtSecret() {
  return process.env.JWT_SECRET || 'ssf_puthoor_sector_dev_secret_change_me';
}

/**
 * Verifies the Bearer JWT token and loads the authoritative user record from MongoDB.
 */
async function verifyToken(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Authentication required. No token provided.' });
    }

    const token = authHeader.slice(7).trim();
    const decoded = jwt.verify(token, getJwtSecret());

    const user = await User.findById(decoded.userId)
      .select('-password')
      .populate('unitId', 'unitName unitCode')
      .populate('secretariatMemberId', 'fullName designation phone');

    if (!user) {
      return res.status(401).json({ message: 'Invalid session. User no longer exists.' });
    }

    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired authentication token.' });
  }
}

/**
 * Restricts access strictly to Sector Admins.
 * Also explicitly rejects any mutation attempt from non-sector admins.
 */
function isSectorAdmin(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ message: 'Authentication required.' });
  }
  if (req.user.role !== 'sector_admin') {
    return res.status(403).json({
      message: 'Forbidden: Sector Admin privileges required for this action.',
    });
  }
  next();
}

/**
 * Restricts access to Unit Admins (and strictly enforces GET-only access).
 */
function isUnitAdmin(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ message: 'Authentication required.' });
  }
  if (req.user.role !== 'unit_admin' || !req.user.unitId) {
    return res.status(403).json({
      message: 'Forbidden: Unit Admin account with an assigned unit is required.',
    });
  }
  if (req.method !== 'GET') {
    return res.status(403).json({
      message: 'Forbidden: Unit Admins have strictly read-only (GET) access.',
    });
  }
  next();
}

/**
 * Defense-in-depth middleware: blocks any POST, PUT, PATCH, or DELETE requests
 * made by a Unit Admin across protected routes.
 */
function blockUnitAdminMutations(req, res, next) {
  if (req.user && req.user.role === 'unit_admin' && req.method !== 'GET') {
    return res.status(403).json({
      message: 'Forbidden: Unit Admins cannot create, modify, or delete data.',
    });
  }
  next();
}

/**
 * Restricts access to Secretariat Members (read-only access to their own dashboard).
 */
function isSecretariatMember(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ message: 'Authentication required.' });
  }
  if (req.user.role !== 'secretariat_member') {
    return res.status(403).json({
      message: 'Forbidden: Secretariat Member privileges required for this route.',
    });
  }
  next();
}

/**
 * Restricts access strictly to the General Secretary.
 */
function isGeneralSecretary(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ message: 'Authentication required.' });
  }
  const designation = req.user.secretariatMemberId?.designation || '';
  if (req.user.role !== 'secretariat_member' || designation !== 'General Secretary') {
    return res.status(403).json({
      message: 'Forbidden: Only the General Secretary is authorized to perform this action.',
    });
  }
  next();
}

/**
 * Restricts access strictly to the Finance Secretary.
 */
function isFinanceSecretary(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ message: 'Authentication required.' });
  }
  const designation = req.user.secretariatMemberId?.designation || '';
  if (req.user.role !== 'secretariat_member' || designation !== 'Finance Secretary') {
    return res.status(403).json({
      message: 'Forbidden: Only the Finance Secretary is authorized to perform this action.',
    });
  }
  next();
}

module.exports = {
  getJwtSecret,
  verifyToken,
  isSectorAdmin,
  isUnitAdmin,
  isSecretariatMember,
  isGeneralSecretary,
  isFinanceSecretary,
  blockUnitAdminMutations,
};
