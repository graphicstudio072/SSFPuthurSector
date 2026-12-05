const mongoose = require('mongoose');

const posterSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      trim: true,
      default: '',
    },
    imageUrl: {
      type: String,
      required: true,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const themeSchema = new mongoose.Schema(
  {
    presetName: { type: String, default: 'Default' },
    primaryColor: { type: String, default: '#0f766e' },
    secondaryColor: { type: String, default: '#10b981' },
    sidebarColor: { type: String, default: '#064e3b' },
    sidebarTextColor: { type: String, default: '#ffffff' },
    headerColor: { type: String, default: '#ffffff' },
    cardColor: { type: String, default: '#ffffff' },
    buttonColor: { type: String, default: '#0f766e' },
    buttonTextColor: { type: String, default: '#ffffff' },
    textAccent: { type: String, default: '#0f766e' },
    borderColor: { type: String, default: '#e2e8f0' },
    borderRadius: { type: String, default: '10px' },
  },
  { _id: false }
);

const botConfigSchema = new mongoose.Schema(
  {
    botName: { type: String, trim: true, default: 'SSF PUTHUR' },
    enabled: { type: Boolean, default: true },
    providerType: {
      type: String,
      enum: ['webhook', 'telegram', 'whatsapp_cloud', 'custom_api'],
      default: 'webhook',
    },
    botToken: { type: String, trim: true, default: '' },
    webhookUrl: { type: String, trim: true, default: '' },
    defaultMessageTemplate: {
      type: String,
      default:
        'Assalamu Alaikum {{fullName}}, your SSF PUTHUR Secretariat Member account ({{designation}}) is ready. Login Username: {{username}}',
    },
  },
  { _id: false }
);

const portalSettingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'default',
      unique: true,
    },
    logoUrl: {
      type: String,
      default: '',
    },
    posters: {
      type: [posterSchema],
      default: [],
    },
    theme: {
      type: themeSchema,
      default: () => ({}),
    },
    botConfig: {
      type: botConfigSchema,
      default: () => ({}),
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('PortalSettings', portalSettingsSchema);
