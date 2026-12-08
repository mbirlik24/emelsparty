import crypto from 'node:crypto';
import {
  buildPublicState,
  ensureDrawIfDue,
  getStorageMode,
  hashPin,
  isUsingDefaultAdminPassword,
  loadState,
  parseJsonBody,
  runDrawOnState,
  saveState,
  sendJson,
  verifyAdminPassword,
  withStateLock,
} from '../lib/store.js';

function buildAdminPayload(state) {
  // Note: NEVER returns assignments map so even the host can participate without spoilers!
  return {
    storageMode: getStorageMode(),
    usingDefaultPassword: isUsingDefaultAdminPassword(),
    state: buildPublicState(state),
  };
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return sendJson(res, 405, { error: 'Sadece POST isteği desteklenir.' });
  }

  try {
    const body = await parseJsonBody(req);
    const password = String(body.password || '');
    const action = String(body.action || 'login');

    if (!verifyAdminPassword(password)) {
      return sendJson(res, 401, {
        error: 'Yönetici şifresi hatalı.',
      });
    }

    if (action === 'login') {
      const state = await ensureDrawIfDue();
      return sendJson(res, 200, buildAdminPayload(state));
    }

    const result = await withStateLock(async () => {
      const state = await loadState();

      if (action === 'updateSettings') {
        const title = String(body.title ?? state.settings.title).trim().slice(0, 80);
        const subtitle = String(body.subtitle ?? state.settings.subtitle).trim().slice(0, 260);
        const partyDate = String(body.partyDate ?? state.settings.partyDate).trim().slice(0, 80);
        const location = String(body.location ?? state.settings.location).trim().slice(0, 120);
        const budget = String(body.budget ?? state.settings.budget).trim().slice(0, 60);

        if (!title) {
          return { statusCode: 400, payload: { error: 'Parti başlığı boş olamaz.' } };
        }

        if (body.drawAt !== undefined && body.drawAt !== null) {
          const parsedDrawAt = Number(body.drawAt);
          if (!Number.isFinite(parsedDrawAt) || parsedDrawAt <= 0) {
            return { statusCode: 400, payload: { error: 'Geçersiz çekiliş zamanı.' } };
          }
          state.settings.drawAt = parsedDrawAt;
        }

        state.settings.title = title;
        state.settings.subtitle = subtitle;
        state.settings.partyDate = partyDate;
        state.settings.location = location;
        state.settings.budget = budget;

        await saveState(state);
        return {
          statusCode: 200,
          payload: {
            message: 'Parti ayarları güncellendi.',
            ...buildAdminPayload(state),
          },
        };
      }

      if (action === 'removeParticipant') {
        const id = String(body.participantId || '');
        if (state.status === 'drawn') {
          return {
            statusCode: 409,
            payload: {
              error: 'Çekiliş tamamlandıktan sonra katılımcı silinemez. Önce çekilişi sıfırlamalısın.',
            },
          };
        }
        const before = state.participants.length;
        state.participants = state.participants.filter((p) => p.id !== id);
        if (state.participants.length === before) {
          return { statusCode: 404, payload: { error: 'Katılımcı bulunamadı.' } };
        }
        await saveState(state);
        return {
          statusCode: 200,
          payload: {
            message: 'Katılımcı listeden kaldırıldı.',
            ...buildAdminPayload(state),
          },
        };
      }

      if (action === 'resetPin') {
        const id = String(body.participantId || '');
        const participant = state.participants.find((p) => p.id === id);
        if (!participant) {
          return { statusCode: 404, payload: { error: 'Katılımcı bulunamadı.' } };
        }
        const tempPin = String(crypto.randomInt(1000, 10000));
        const { salt, hash } = hashPin(tempPin);
        participant.pinSalt = salt;
        participant.pinHash = hash;
        await saveState(state);
        return {
          statusCode: 200,
          payload: {
            message: `${participant.name} için yeni geçici PIN: ${tempPin}`,
            tempPin,
            participantName: participant.name,
            ...buildAdminPayload(state),
          },
        };
      }

      if (action === 'drawNow') {
        if (state.status === 'drawn') {
          return { statusCode: 409, payload: { error: 'Çekiliş zaten yapıldı.' } };
        }
        if (state.participants.length < 2) {
          return {
            statusCode: 400,
            payload: { error: 'Çekilişi başlatmak için en az 2 katılımcı olmalı.' },
          };
        }
        runDrawOnState(state);
        state.settings.drawAt = Date.now();
        await saveState(state);
        return {
          statusCode: 200,
          payload: {
            message: 'Çekiliş tamamlandı! Herkes artık yalnızca kendi eşleşmesini görebilir.',
            ...buildAdminPayload(state),
          },
        };
      }

      if (action === 'resetDraw') {
        state.status = 'waiting';
        state.drawnAt = null;
        state.assignments = {};
        // Push countdown at least 1 hour ahead if it was in the past
        if (!state.settings.drawAt || state.settings.drawAt <= Date.now()) {
          state.settings.drawAt = Date.now() + 60 * 60 * 1000;
        }
        await saveState(state);
        return {
          statusCode: 200,
          payload: {
            message: 'Çekiliş sıfırlandı ve geri sayım yeniden açıldı.',
            ...buildAdminPayload(state),
          },
        };
      }

      if (action === 'clearAll') {
        state.status = 'waiting';
        state.drawnAt = null;
        state.participants = [];
        state.assignments = {};
        if (!state.settings.drawAt || state.settings.drawAt <= Date.now()) {
          state.settings.drawAt = Date.now() + 24 * 60 * 60 * 1000;
        }
        await saveState(state);
        return {
          statusCode: 200,
          payload: {
            message: 'Tüm katılımcılar ve çekiliş sıfırlandı.',
            ...buildAdminPayload(state),
          },
        };
      }

      return { statusCode: 400, payload: { error: 'Bilinmeyen yönetici işlemi.' } };
    });

    return sendJson(res, result.statusCode, result.payload);
  } catch (err) {
    console.error('[api/admin]', err);
    return sendJson(res, 500, {
      error: 'Yönetici işlemi sırasında bir hata oluştu.',
    });
  }
}
