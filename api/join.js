import crypto from 'node:crypto';
import {
  buildPublicState,
  cleanDisplayName,
  cleanWishHint,
  generateToken,
  hashPin,
  hashToken,
  loadState,
  normalizeName,
  parseJsonBody,
  runDrawOnState,
  saveState,
  sendJson,
  validatePin,
  withStateLock,
} from '../lib/store.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return sendJson(res, 405, { error: 'Sadece POST isteği desteklenir.' });
  }

  try {
    const body = await parseJsonBody(req);
    const displayName = cleanDisplayName(body.name);
    const pin = String(body.pin || '').trim();
    const wishHint = cleanWishHint(body.wishHint);

    if (displayName.length < 2 || displayName.length > 40) {
      return sendJson(res, 400, {
        error: 'Lütfen 2 ile 40 karakter arasında geçerli bir isim girin.',
      });
    }

    if (!validatePin(pin)) {
      return sendJson(res, 400, {
        error: 'Lütfen 4 ila 6 haneli sadece rakamlardan oluşan bir PIN belirleyin.',
      });
    }

    const result = await withStateLock(async () => {
      const state = await loadState();

      // If timer already passed and >=2 people were already registered, finalize draw first
      if (
        state.status === 'waiting' &&
        typeof state.settings.drawAt === 'number' &&
        Date.now() >= state.settings.drawAt &&
        state.participants.length >= 2
      ) {
        runDrawOnState(state);
        await saveState(state);
      }

      if (state.status === 'drawn') {
        return {
          statusCode: 409,
          payload: {
            error:
              'Çekiliş tamamlandı, yeni kayıt alınamıyor. Daha önce katıldıysan ismin ve PIN kodunla sonucunu görebilirsin.',
          },
        };
      }

      const norm = normalizeName(displayName);
      const duplicate = state.participants.find((p) => p.normalizedName === norm);
      if (duplicate) {
        return {
          statusCode: 409,
          payload: {
            error:
              'Bu isimle zaten bir katılım var. Farklı bir soyisim/takma ad ekleyebilir veya kendi PIN kodunla giriş yapabilirsin.',
          },
        };
      }

      const { salt, hash } = hashPin(pin);
      const token = generateToken();
      const participant = {
        id: crypto.randomUUID(),
        name: displayName,
        normalizedName: norm,
        wishHint,
        pinSalt: salt,
        pinHash: hash,
        tokenHash: hashToken(token),
        joinedAt: Date.now(),
      };

      state.participants.push(participant);

      // If countdown had already elapsed while waiting for a 2nd participant, draw now!
      if (
        typeof state.settings.drawAt === 'number' &&
        Date.now() >= state.settings.drawAt &&
        state.participants.length >= 2
      ) {
        runDrawOnState(state);
      }

      await saveState(state);

      return {
        statusCode: 201,
        payload: {
          token,
          state: buildPublicState(state, token),
        },
      };
    });

    return sendJson(res, result.statusCode, result.payload);
  } catch (err) {
    console.error('[api/join]', err);
    return sendJson(res, 500, {
      error: 'Katılım kaydedilirken bir hata oluştu. Lütfen tekrar deneyin.',
    });
  }
}
