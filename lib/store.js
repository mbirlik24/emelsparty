import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

const STATE_KEY = 'emelsparty:state:v1';
const LOCK_KEY = 'emelsparty:draw_lock:v1';
const DEFAULT_ADMIN_PASSWORD = 'emel2026';

let localMutex = Promise.resolve();

function getRedisConfig() {
  const url =
    process.env.UPSTASH_REDIS_REST_URL ||
    process.env.KV_REST_API_URL ||
    '';
  const token =
    process.env.UPSTASH_REDIS_REST_TOKEN ||
    process.env.KV_REST_API_TOKEN ||
    '';
  if (url && token) {
    return { url: url.replace(/\/+$/, ''), token };
  }
  return null;
}

export function getStorageMode() {
  if (getRedisConfig()) return 'redis';
  if (process.env.VERCEL) return 'ephemeral';
  return 'local';
}

function getLocalFilePath() {
  if (process.env.VERCEL) {
    return '/tmp/emelsparty-state.json';
  }
  return path.join(process.cwd(), 'data', 'party-state.json');
}

async function redisCommand(commandArgs) {
  const config = getRedisConfig();
  if (!config) {
    throw new Error('Redis is not configured');
  }
  const response = await fetch(config.url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(commandArgs),
  });
  if (!response.ok) {
    const text = await response.text().catch(() => '');
    throw new Error(`Redis HTTP ${response.status}: ${text}`);
  }
  const data = await response.json();
  if (data.error) {
    throw new Error(`Redis error: ${data.error}`);
  }
  return data.result;
}

export function createDefaultState() {
  const now = Date.now();
  // Default countdown: 24 hours from first boot, rounded to next clean hour
  const defaultDrawAt = Math.ceil((now + 24 * 60 * 60 * 1000) / (60 * 60 * 1000)) * (60 * 60 * 1000);
  return {
    version: 1,
    settings: {
      title: "Emel's Christmas Party",
      subtitle:
        'İsmini yaz, gizli PIN kodunu belirle ve geri sayımı bekle. Süre dolduğunda yalnızca senin hediye alacağın kişi açılacak.',
      partyDate: '27 Aralık Cumartesi · 20:00',
      location: 'Detaylar yakında paylaşılacak',
      budget: '750 TL',
      drawAt: defaultDrawAt,
    },
    status: 'waiting', // 'waiting' | 'drawn'
    drawnAt: null,
    participants: [],
    assignments: {}, // { [giverId]: recipientId } - NEVER exposed publicly
    updatedAt: now,
  };
}

export async function loadState() {
  const redis = getRedisConfig();
  if (redis) {
    const raw = await redisCommand(['GET', STATE_KEY]);
    if (!raw) {
      const initial = createDefaultState();
      await saveState(initial);
      return initial;
    }
    return typeof raw === 'string' ? JSON.parse(raw) : raw;
  }

  const filePath = getLocalFilePath();
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    return JSON.parse(raw);
  } catch (err) {
    if (err && err.code === 'ENOENT') {
      const initial = createDefaultState();
      await saveState(initial);
      return initial;
    }
    throw err;
  }
}

export async function saveState(state) {
  state.updatedAt = Date.now();
  const serialized = JSON.stringify(state, null, 2);
  const redis = getRedisConfig();
  if (redis) {
    await redisCommand(['SET', STATE_KEY, serialized]);
    return state;
  }

  const filePath = getLocalFilePath();
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  const tempPath = `${filePath}.${crypto.randomBytes(4).toString('hex')}.tmp`;
  await fs.writeFile(tempPath, serialized, 'utf8');
  await fs.rename(tempPath, filePath);
  return state;
}

/**
 * Serializes mutations locally and uses an atomic NX lock on Redis
 * so concurrent joins or simultaneous T=0 draws never overwrite each other.
 */
export async function withStateLock(fn) {
  const redis = getRedisConfig();
  if (!redis) {
    let release;
    const prev = localMutex;
    localMutex = new Promise((resolve) => {
      release = resolve;
    });
    await prev;
    try {
      return await fn();
    } finally {
      release();
    }
  }

  const lockToken = crypto.randomBytes(12).toString('hex');
  let acquired = false;
  for (let attempt = 0; attempt < 25; attempt++) {
    const res = await redisCommand(['SET', LOCK_KEY, lockToken, 'NX', 'EX', '10']);
    if (res === 'OK') {
      acquired = true;
      break;
    }
    await new Promise((r) => setTimeout(r, 80 + crypto.randomInt(60)));
  }

  if (!acquired) {
    throw new Error('Sistem şu an meşgul, lütfen birkaç saniye sonra tekrar deneyin.');
  }

  try {
    return await fn();
  } finally {
    try {
      const current = await redisCommand(['GET', LOCK_KEY]);
      if (current === lockToken) {
        await redisCommand(['DEL', LOCK_KEY]);
      }
    } catch {
      // Ignore lock release error; TTL will expire automatically
    }
  }
}

export function normalizeName(name) {
  return String(name || '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLocaleLowerCase('tr-TR');
}

export function cleanDisplayName(name) {
  return String(name || '')
    .trim()
    .replace(/\s+/g, ' ');
}

export function cleanWishHint(hint) {
  return String(hint || '')
    .trim()
    .replace(/\s+/g, ' ')
    .slice(0, 140);
}

export function validatePin(pin) {
  return /^\d{4,6}$/.test(String(pin || '').trim());
}

export function hashPin(pin, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(String(pin).trim(), salt, 32).toString('hex');
  return { salt, hash };
}

export function verifyPin(pin, salt, expectedHash) {
  const candidate = crypto.scryptSync(String(pin).trim(), salt, 32);
  const expected = Buffer.from(expectedHash, 'hex');
  if (candidate.length !== expected.length) return false;
  return crypto.timingSafeEqual(candidate, expected);
}

export function generateToken() {
  return crypto.randomBytes(32).toString('hex');
}

export function hashToken(token) {
  return crypto.createHash('sha256').update(String(token || '')).digest('hex');
}

export function getAdminPassword() {
  return process.env.ADMIN_PASSWORD || DEFAULT_ADMIN_PASSWORD;
}

export function isUsingDefaultAdminPassword() {
  return !process.env.ADMIN_PASSWORD;
}

export function verifyAdminPassword(candidate) {
  const expected = getAdminPassword();
  const a = crypto.createHash('sha256').update(String(candidate || '')).digest();
  const b = crypto.createHash('sha256').update(String(expected)).digest();
  return crypto.timingSafeEqual(a, b);
}

/**
 * Generates a cryptographically uniform random derangement so that:
 * - Nobody draws themselves (assignments[id] !== id)
 * - Every participant gives exactly one gift and receives exactly one gift
 */
export function createDerangement(ids) {
  if (ids.length < 2) {
    throw new Error('Çekiliş için en az 2 katılımcı gereklidir.');
  }

  for (let attempt = 0; attempt < 120; attempt++) {
    const shuffled = [...ids];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = crypto.randomInt(i + 1);
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    let valid = true;
    for (let i = 0; i < ids.length; i++) {
      if (shuffled[i] === ids[i]) {
        valid = false;
        break;
      }
    }
    if (valid) {
      const map = {};
      for (let i = 0; i < ids.length; i++) {
        map[ids[i]] = shuffled[i];
      }
      return map;
    }
  }

  // Fallback: Sattolo's algorithm always produces a single-cycle derangement
  const cycle = [...ids];
  for (let i = cycle.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i);
    [cycle[i], cycle[j]] = [cycle[j], cycle[i]];
  }
  const map = {};
  for (let i = 0; i < ids.length; i++) {
    map[ids[i]] = cycle[i];
  }
  return map;
}

export function runDrawOnState(state) {
  if (state.participants.length < 2) {
    throw new Error('Çekiliş için en az 2 katılımcı gereklidir.');
  }
  const ids = state.participants.map((p) => p.id);
  state.assignments = createDerangement(ids);
  state.status = 'drawn';
  state.drawnAt = Date.now();
  return state;
}

/**
 * Checks if the countdown has expired and automatically performs
 * the authoritative Secret Santa draw once under lock.
 */
export async function ensureDrawIfDue() {
  const current = await loadState();
  const now = Date.now();
  const isDue =
    current.status === 'waiting' &&
    typeof current.settings.drawAt === 'number' &&
    now >= current.settings.drawAt &&
    current.participants.length >= 2;

  if (!isDue) {
    return current;
  }

  return withStateLock(async () => {
    const fresh = await loadState();
    const stillDue =
      fresh.status === 'waiting' &&
      typeof fresh.settings.drawAt === 'number' &&
      Date.now() >= fresh.settings.drawAt &&
      fresh.participants.length >= 2;

    if (!stillDue) {
      return fresh;
    }
    runDrawOnState(fresh);
    await saveState(fresh);
    return fresh;
  });
}

export function extractBearerToken(req) {
  const header = req.headers?.authorization || req.headers?.Authorization || '';
  if (typeof header !== 'string') return '';
  const match = header.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : '';
}

export function findParticipantByToken(state, token) {
  if (!token) return null;
  const targetHash = hashToken(token);
  return state.participants.find((p) => p.tokenHash === targetHash) || null;
}

/**
 * Builds the strictly privacy-preserving public payload:
 * - Before draw: ONLY participant names and countdown.
 * - After draw: Still ONLY participant names globally; ONLY the authenticated
 *   user receives their own single matched recipient.
 */
export function buildPublicState(state, bearerToken = '') {
  const now = Date.now();
  const meParticipant = findParticipantByToken(state, bearerToken);

  let me = null;
  if (meParticipant) {
    let assignment = null;
    if (state.status === 'drawn' && state.assignments && state.assignments[meParticipant.id]) {
      const recipientId = state.assignments[meParticipant.id];
      const recipient = state.participants.find((p) => p.id === recipientId);
      if (recipient) {
        assignment = {
          name: recipient.name,
          wishHint: recipient.wishHint || '',
        };
      }
    }
    me = {
      id: meParticipant.id,
      name: meParticipant.name,
      wishHint: meParticipant.wishHint || '',
      joinedAt: meParticipant.joinedAt,
      assignment,
    };
  }

  const drawPendingReason =
    state.status === 'waiting' &&
    typeof state.settings.drawAt === 'number' &&
    now >= state.settings.drawAt &&
    state.participants.length < 2
      ? 'need_more_participants'
      : null;

  return {
    settings: {
      title: state.settings.title,
      subtitle: state.settings.subtitle,
      partyDate: state.settings.partyDate,
      location: state.settings.location,
      budget: state.settings.budget,
      drawAt: state.settings.drawAt,
    },
    status: state.status,
    drawnAt: state.drawnAt,
    serverNow: now,
    drawPendingReason,
    participantCount: state.participants.length,
    participants: state.participants.map((p) => ({
      id: p.id,
      name: p.name,
      joinedAt: p.joinedAt,
    })),
    me,
  };
}

export async function parseJsonBody(req) {
  if (req.body && typeof req.body === 'object') {
    return req.body;
  }
  if (typeof req.body === 'string' && req.body.trim()) {
    return JSON.parse(req.body);
  }
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  return JSON.parse(raw);
}

export function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  res.end(body);
}
