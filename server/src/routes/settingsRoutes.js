const express = require('express');
const mongoose = require('mongoose');
const PortalSettings = require('../models/PortalSettings');
const { verifyToken, blockUnitAdminMutations, isSectorAdmin } = require('../middleware/auth');

const router = express.Router();

const MAX_DATA_URL_LENGTH = 4 * 1024 * 1024; // ~3MB binary image encoded in base64

async function getOrCreateSettings() {
  let settings = await PortalSettings.findOne({ key: 'default' });
  if (!settings) {
    settings = await PortalSettings.create({ key: 'default', logoUrl: '', posters: [] });
  }
  return settings;
}

function isValidImageDataUrl(value) {
  if (typeof value !== 'string') return false;
  if (!value.startsWith('data:image/')) return false;
  if (value.length > MAX_DATA_URL_LENGTH) return false;
  return true;
}

// GET /api/settings/public - Read site logo, poster banners & theme across the portal
router.get('/public', async (req, res, next) => {
  try {
    const settings = await getOrCreateSettings();
    return res.json({
      logoUrl: settings.logoUrl || '',
      posters: settings.posters || [],
      theme: settings.theme || {
        presetName: 'Default',
        primaryColor: '#0f766e',
        secondaryColor: '#10b981',
        sidebarColor: '#064e3b',
        sidebarTextColor: '#ffffff',
        headerColor: '#ffffff',
        cardColor: '#ffffff',
        buttonColor: '#0f766e',
        buttonTextColor: '#ffffff',
        textAccent: '#0f766e',
        borderColor: '#e2e8f0',
        borderRadius: '10px',
      },
    });
  } catch (err) {
    next(err);
  }
});

// PUT /api/settings/logo - Upload or clear site logo (Sector Admin only)
router.put('/logo', verifyToken, blockUnitAdminMutations, isSectorAdmin, async (req, res, next) => {
  try {
    const { logoUrl } = req.body || {};
    if (logoUrl !== '' && !isValidImageDataUrl(logoUrl)) {
      return res.status(400).json({
        message: 'Invalid logo image. Please upload an image file under 3 MB.',
      });
    }

    const settings = await getOrCreateSettings();
    settings.logoUrl = logoUrl || '';
    await settings.save();

    return res.json({
      message: logoUrl ? 'Site logo updated successfully.' : 'Site logo reset to default.',
      logoUrl: settings.logoUrl,
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/settings/posters - Upload one or more poster images (Sector Admin only)
router.post(
  '/posters',
  verifyToken,
  blockUnitAdminMutations,
  isSectorAdmin,
  async (req, res, next) => {
    try {
      const body = req.body || {};
      const incoming = Array.isArray(body.posters)
        ? body.posters
        : body.imageUrl
        ? [{ title: body.title || '', imageUrl: body.imageUrl }]
        : [];

      if (incoming.length === 0) {
        return res.status(400).json({ message: 'Please provide at least one poster image.' });
      }

      const validPosters = [];
      for (const item of incoming) {
        if (!item || !isValidImageDataUrl(item.imageUrl)) {
          return res.status(400).json({
            message: 'Each poster must be a valid image file under 3 MB.',
          });
        }
        validPosters.push({
          title: item.title ? String(item.title).trim() : '',
          imageUrl: item.imageUrl,
        });
      }

      const settings = await getOrCreateSettings();
      settings.posters.push(...validPosters);
      await settings.save();

      return res.status(201).json({
        message: `${validPosters.length} poster(s) uploaded successfully.`,
        posters: settings.posters,
      });
    } catch (err) {
      next(err);
    }
  }
);

// DELETE /api/settings/posters/:posterId - Remove a poster (Sector Admin only)
router.delete(
  '/posters/:posterId',
  verifyToken,
  blockUnitAdminMutations,
  isSectorAdmin,
  async (req, res, next) => {
    try {
      const { posterId } = req.params;
      if (!mongoose.Types.ObjectId.isValid(posterId)) {
        return res.status(400).json({ message: 'Invalid poster ID.' });
      }

      const settings = await getOrCreateSettings();
      const before = settings.posters.length;
      settings.posters = settings.posters.filter((p) => String(p._id) !== String(posterId));

      if (settings.posters.length === before) {
        return res.status(404).json({ message: 'Poster not found.' });
      }

      await settings.save();
      return res.json({
        message: 'Poster removed successfully.',
        posters: settings.posters,
      });
    } catch (err) {
      next(err);
    }
  }
);

// PUT /api/settings/theme - Save theme preset & custom colors (Sector Admin only)
router.put('/theme', verifyToken, blockUnitAdminMutations, isSectorAdmin, async (req, res, next) => {
  try {
    const { theme } = req.body || {};
    if (!theme || typeof theme !== 'object') {
      return res.status(400).json({ message: 'Invalid theme configuration provided.' });
    }

    const settings = await getOrCreateSettings();
    settings.theme = {
      presetName: theme.presetName || 'Custom',
      primaryColor: theme.primaryColor || '#0f766e',
      secondaryColor: theme.secondaryColor || '#10b981',
      sidebarColor: theme.sidebarColor || '#064e3b',
      sidebarTextColor: theme.sidebarTextColor || '#ffffff',
      headerColor: theme.headerColor || '#ffffff',
      cardColor: theme.cardColor || '#ffffff',
      buttonColor: theme.buttonColor || '#0f766e',
      buttonTextColor: theme.buttonTextColor || '#ffffff',
      textAccent: theme.textAccent || '#0f766e',
      borderColor: theme.borderColor || '#e2e8f0',
      borderRadius: theme.borderRadius || '10px',
    };
    await settings.save();

    return res.json({
      message: 'Theme settings updated successfully.',
      theme: settings.theme,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/settings/bot - Read SSF PUTHUR / custom bot configuration (Sector Admin only)
router.get('/bot', verifyToken, blockUnitAdminMutations, isSectorAdmin, async (req, res, next) => {
  try {
    const settings = await getOrCreateSettings();
    return res.json({
      botConfig: settings.botConfig || {
        botName: 'SSF PUTHUR',
        enabled: true,
        providerType: 'webhook',
        botToken: '',
        webhookUrl: '',
        defaultMessageTemplate:
          'Assalamu Alaikum {{fullName}}, your SSF PUTHUR Secretariat Member account ({{designation}}) is ready. Login Username: {{username}}',
      },
    });
  } catch (err) {
    next(err);
  }
});

// PUT /api/settings/bot - Save SSF PUTHUR / custom bot configuration (Sector Admin only)
router.put('/bot', verifyToken, blockUnitAdminMutations, isSectorAdmin, async (req, res, next) => {
  try {
    const { botConfig } = req.body || {};
    if (!botConfig || typeof botConfig !== 'object') {
      return res.status(400).json({ message: 'Invalid bot configuration provided.' });
    }

    const settings = await getOrCreateSettings();
    settings.botConfig = {
      botName: botConfig.botName ? String(botConfig.botName).trim() : 'SSF PUTHUR',
      enabled: botConfig.enabled !== undefined ? Boolean(botConfig.enabled) : true,
      providerType: ['webhook', 'telegram', 'whatsapp_cloud', 'custom_api'].includes(
        botConfig.providerType
      )
        ? botConfig.providerType
        : 'webhook',
      botToken: botConfig.botToken ? String(botConfig.botToken).trim() : '',
      webhookUrl: botConfig.webhookUrl ? String(botConfig.webhookUrl).trim() : '',
      defaultMessageTemplate:
        botConfig.defaultMessageTemplate !== undefined
          ? String(botConfig.defaultMessageTemplate)
          : settings.botConfig?.defaultMessageTemplate || '',
    };
    await settings.save();

    return res.json({
      message: 'Bot configuration saved successfully.',
      botConfig: settings.botConfig,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
