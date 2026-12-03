const crypto = require('crypto');

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).end();

  const token = process.env.META_PIXEL_TOKEN;
  if (!token) return res.status(500).json({ error: 'Token nao configurado' });

  const { email, value, currency = 'BRL', event_id, fbc, fbp, event_source_url } = req.body || {};

  const em_hash = email
    ? crypto.createHash('sha256').update(email.trim().toLowerCase()).digest('hex')
    : null;

  const user_data = {};
  if (em_hash) user_data.em = [em_hash];
  if (fbc) user_data.fbc = fbc;
  if (fbp) user_data.fbp = fbp;

  const event = {
    event_name: 'Purchase',
    event_time: Math.floor(Date.now() / 1000),
    action_source: 'website',
    event_source_url: event_source_url || req.headers.referer || 'https://gestao-financeira.vercel.app/obrigado',
    event_id: event_id || ('purchase_' + Date.now()),
    user_data,
    custom_data: {
      currency,
      value: String(value || '0'),
    },
  };

  try {
    const response = await fetch(
      'https://graph.facebook.com/v21.0/1413086240820291/events?access_token=' + token,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: [event] }),
      }
    );
    const result = await response.json();
    return res.status(200).json(result);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};
