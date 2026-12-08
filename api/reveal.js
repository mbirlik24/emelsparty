import {
  buildPublicState,
  ensureDrawIfDue,
  generateToken,
  hashToken,
  loadState,
  normalizeName,
  parseJsonBody,
  saveState,
  sendJson,
  verifyPin,
  withStateLock,
} from '../lib/store.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return sendJson(res, 405, { error: 'Sadece POST isteği desteklenir.' });
  }

  try {
    const body = await parseJsonBody(req);
    const norm = normalizeName(body.name);
    const pin = String(body.pin || '').trim();

    if (!norm || !pin) {
      return sendJson(res, 400, {
        error: 'Lütfen ismini ve belirlediğin PIN kodunu gir.',
      });
    }

    // Ensure automatic draw runs if countdown has already expired
    await ensureDrawIfDue();

    const result = await withStateLock(async () => {
      const state = await loadState();
      const participant = state.participants.find((p) => p.normalizedName === norm);

      if (!participant || !verifyPin(pin, participant.pinSalt, participant.pinHash)) {
        return {
          statusCode: 401,
          payload: {
            error: 'İsim veya PIN kodu hatalı. Lütfen kontrol edip tekrar dene.',
          },
        };
      }

      // Issue a fresh device session token
      const token = generateToken();
      participant.tokenHash = hashToken(token);
      await saveState(state);

      return {
        statusCode: 200,
        payload: {
          token,
          state: buildPublicState(state, token),
        },
      };
    });

    return sendJson(res, result.statusCode, result.payload);
  } catch (err) {
    console.error('[api/reveal]', err);
    return sendJson(res, 500, {
      error: 'Doğrulama sırasında bir hata oluştu.',
    });
  }
}
