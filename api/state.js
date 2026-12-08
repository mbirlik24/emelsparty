import {
  buildPublicState,
  ensureDrawIfDue,
  extractBearerToken,
  sendJson,
} from '../lib/store.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return sendJson(res, 405, { error: 'Sadece GET isteği desteklenir.' });
  }

  try {
    const state = await ensureDrawIfDue();
    const token = extractBearerToken(req);
    const payload = buildPublicState(state, token);
    return sendJson(res, 200, payload);
  } catch (err) {
    console.error('[api/state]', err);
    return sendJson(res, 500, {
      error: 'Parti bilgileri yüklenirken bir hata oluştu.',
    });
  }
}
