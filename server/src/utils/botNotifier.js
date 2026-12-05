const PortalSettings = require('../models/PortalSettings');

async function dispatchBotMessage({ phone, message, memberName = '', designation = '', username = '' }) {
  const settings = await PortalSettings.findOne({ key: 'default' }).lean();
  const botConfig = settings?.botConfig || {
    botName: 'SSF PUTHUR',
    enabled: true,
    providerType: 'webhook',
    botToken: '',
    webhookUrl: '',
  };

  if (!botConfig.enabled) {
    return {
      sent: false,
      botName: botConfig.botName || 'SSF PUTHUR',
      reason: 'Bot notifications are currently disabled in Portal Settings.',
    };
  }

  const finalMessage = String(message || '')
    .replace(/\{\{fullName\}\}/g, memberName)
    .replace(/\{\{designation\}\}/g, designation)
    .replace(/\{\{username\}\}/g, username);

  // If a custom webhook/API URL is configured, forward the payload
  if (botConfig.webhookUrl && /^https?:\/\//i.test(botConfig.webhookUrl)) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    try {
      const headers = { 'Content-Type': 'application/json' };
      if (botConfig.botToken) {
        headers.Authorization = `Bearer ${botConfig.botToken}`;
      }

      const response = await fetch(botConfig.webhookUrl, {
        method: 'POST',
        headers,
        signal: controller.signal,
        body: JSON.stringify({
          botName: botConfig.botName || 'SSF PUTHUR',
          providerType: botConfig.providerType || 'webhook',
          botToken: botConfig.botToken || undefined,
          to: phone,
          phone,
          message: finalMessage,
          member: { fullName: memberName, designation, username },
        }),
      });

      return {
        sent: response.ok,
        mode: 'custom_webhook',
        statusCode: response.status,
        botName: botConfig.botName || 'SSF PUTHUR',
        phone,
        message: finalMessage,
      };
    } catch (err) {
      return {
        sent: false,
        mode: 'custom_webhook',
        botName: botConfig.botName || 'SSF PUTHUR',
        phone,
        message: finalMessage,
        reason: err.message || 'Custom bot webhook request failed.',
      };
    } finally {
      clearTimeout(timeout);
    }
  }

  // Default built-in SSF PUTHUR portal bot dispatch log
  console.log(`[BOT:${botConfig.botName || 'SSF PUTHUR'}] To: ${phone} | Message: ${finalMessage}`);
  return {
    sent: true,
    mode: 'built_in_bot',
    botName: botConfig.botName || 'SSF PUTHUR',
    phone,
    message: finalMessage,
  };
}

module.exports = { dispatchBotMessage };
