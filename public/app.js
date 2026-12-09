const TOKEN_STORAGE_KEY = 'emelsparty_participant_token_v1';

const appState = {
  data: null,
  token: localStorage.getItem(TOKEN_STORAGE_KEY) || '',
  serverOffsetMs: 0,
  wantsPinLoginBeforeDraw: false,
  isEnvelopeOpened: false,
  hasTriggeredExpirySync: false,
  hasCelebratedDraw: false,
  adminPassword: '',
  adminMeta: null,
};

const els = {
  partyTitle: document.getElementById('party-title'),
  partySubtitle: document.getElementById('party-subtitle'),
  metaDate: document.getElementById('meta-date'),
  metaLocation: document.getElementById('meta-location'),
  metaBudget: document.getElementById('meta-budget'),
  metaDateWrap: document.getElementById('meta-date-wrap'),
  metaLocationWrap: document.getElementById('meta-location-wrap'),
  metaBudgetWrap: document.getElementById('meta-budget-wrap'),
  statusPill: document.getElementById('status-pill'),
  statusPillText: document.getElementById('status-pill-text'),

  countdownSection: document.getElementById('countdown-section'),
  countdownActiveView: document.getElementById('countdown-active-view'),
  countdownDoneView: document.getElementById('countdown-done-view'),
  cdDays: document.getElementById('cd-days'),
  cdHours: document.getElementById('cd-hours'),
  cdMinutes: document.getElementById('cd-minutes'),
  cdSeconds: document.getElementById('cd-seconds'),
  countdownTargetNote: document.getElementById('countdown-target-note'),
  pendingMoreAlert: document.getElementById('pending-more-alert'),

  viewJoin: document.getElementById('view-join'),
  joinForm: document.getElementById('join-form'),
  joinName: document.getElementById('join-name'),
  joinPin: document.getElementById('join-pin'),
  joinWish: document.getElementById('join-wish'),
  joinError: document.getElementById('join-error'),
  joinSubmitBtn: document.getElementById('join-submit-btn'),
  toggleJoinPin: document.getElementById('toggle-join-pin'),
  switchToLoginBtn: document.getElementById('switch-to-login-btn'),

  viewWaitingPass: document.getElementById('view-waiting-pass'),
  passGreeting: document.getElementById('pass-greeting'),
  passWishWrap: document.getElementById('pass-wish-wrap'),
  passWishText: document.getElementById('pass-wish-text'),
  passShareBtn: document.getElementById('pass-share-btn'),
  passLogoutBtn: document.getElementById('pass-logout-btn'),

  viewPinLogin: document.getElementById('view-pin-login'),
  loginCardTitle: document.getElementById('login-card-title'),
  loginCardDesc: document.getElementById('login-card-desc'),
  loginForm: document.getElementById('login-form'),
  loginNameSelect: document.getElementById('login-name-select'),
  loginPin: document.getElementById('login-pin'),
  toggleLoginPin: document.getElementById('toggle-login-pin'),
  loginError: document.getElementById('login-error'),
  loginSubmitBtn: document.getElementById('login-submit-btn'),
  loginSubmitLabel: document.getElementById('login-submit-label'),
  backToJoinWrap: document.getElementById('back-to-join-wrap'),
  switchToJoinBtn: document.getElementById('switch-to-join-btn'),

  viewRevealStage: document.getElementById('view-reveal-stage'),
  envelopeClosed: document.getElementById('envelope-closed'),
  envelopeClickTarget: document.getElementById('envelope-click-target'),
  envelopeGreeting: document.getElementById('envelope-greeting'),
  unwrapBtn: document.getElementById('unwrap-btn'),
  revealSwitchUserBtn: document.getElementById('reveal-switch-user-btn'),
  envelopeOpened: document.getElementById('envelope-opened'),
  letterpressFor: document.getElementById('letterpress-for'),
  recipientName: document.getElementById('recipient-name'),
  recipientWishWrap: document.getElementById('recipient-wish-wrap'),
  recipientWishText: document.getElementById('recipient-wish-text'),
  letterpressMeta: document.getElementById('letterpress-meta'),
  hideCardBtn: document.getElementById('hide-card-btn'),
  openedLogoutBtn: document.getElementById('opened-logout-btn'),

  participantCountBadge: document.getElementById('participant-count-badge'),
  lobbyNote: document.getElementById('lobby-note'),
  participantList: document.getElementById('participant-list'),
  emptyLobby: document.getElementById('empty-lobby'),

  openAdminBtn: document.getElementById('open-admin-btn'),
  adminModal: document.getElementById('admin-modal'),
  closeAdminBtn: document.getElementById('close-admin-btn'),
  adminAuthView: document.getElementById('admin-auth-view'),
  adminAuthError: document.getElementById('admin-auth-error'),
  adminLoginForm: document.getElementById('admin-login-form'),
  adminPasswordInput: document.getElementById('admin-password-input'),
  adminDashboardView: document.getElementById('admin-dashboard-view'),
  adminStorageBadge: document.getElementById('admin-storage-badge'),
  adminFeedback: document.getElementById('admin-feedback'),
  adminCopyLinkBtn: document.getElementById('admin-copy-link-btn'),
  adminWhatsappLink: document.getElementById('admin-whatsapp-link'),
  adminSettingsForm: document.getElementById('admin-settings-form'),
  admTitle: document.getElementById('adm-title'),
  admSubtitle: document.getElementById('adm-subtitle'),
  admPartyDate: document.getElementById('adm-party-date'),
  admBudget: document.getElementById('adm-budget'),
  admLocation: document.getElementById('adm-location'),
  admDrawAt: document.getElementById('adm-draw-at'),
  adminDrawNowBtn: document.getElementById('admin-draw-now-btn'),
  adminResetDrawBtn: document.getElementById('admin-reset-draw-btn'),
  adminClearAllBtn: document.getElementById('admin-clear-all-btn'),
  adminCount: document.getElementById('admin-count'),
  adminParticipantList: document.getElementById('admin-participant-list'),

  toast: document.getElementById('toast'),
};

/* ==========================================================================
   Helpers & API Client
   ========================================================================== */

let toastTimer = null;
function showToast(message) {
  els.toast.textContent = message;
  els.toast.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    els.toast.classList.remove('visible');
  }, 3200);
}

function showAlert(el, message, type = 'error') {
  el.textContent = message;
  el.className = `alert alert-${type}`;
  el.classList.remove('hidden');
}

function hideAlert(el) {
  el.classList.add('hidden');
  el.textContent = '';
}

function saveToken(token) {
  appState.token = token || '';
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

function pad2(num) {
  return String(Math.max(0, Math.floor(num))).padStart(2, '0');
}

function formatTurkishDateTime(ts) {
  try {
    return new Intl.DateTimeFormat('tr-TR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(ts));
  } catch {
    return new Date(ts).toLocaleString('tr-TR');
  }
}

function toDateTimeLocalValue(ts) {
  const d = new Date(ts);
  const year = d.getFullYear();
  const month = pad2(d.getMonth() + 1);
  const day = pad2(d.getDate());
  const hour = pad2(d.getHours());
  const minute = pad2(d.getMinutes());
  return `${year}-${month}-${day}T${hour}:${minute}`;
}

async function apiRequest(url, options = {}) {
  const headers = {
    ...(options.headers || {}),
  };
  if (options.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  if (appState.token && !headers.Authorization) {
    headers.Authorization = `Bearer ${appState.token}`;
  }

  const res = await fetch(url, {
    ...options,
    headers,
    cache: 'no-store',
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Beklenmeyen bir hata oluştu.');
  }
  return data;
}

/* ==========================================================================
   State Fetch & Rendering
   ========================================================================== */

let fetchInFlight = false;

async function refreshState() {
  if (fetchInFlight) return;
  fetchInFlight = true;
  try {
    const data = await apiRequest('/api/state');
    applyState(data);
  } catch (err) {
    console.warn('State refresh failed:', err.message);
  } finally {
    fetchInFlight = false;
  }
}

function applyState(data) {
  const previousStatus = appState.data?.status;
  appState.data = data;

  if (typeof data.serverNow === 'number') {
    appState.serverOffsetMs = data.serverNow - Date.now();
  }

  // If our saved token is no longer valid (e.g., list cleared or participant removed), clear it
  if (appState.token && !data.me) {
    saveToken('');
    appState.isEnvelopeOpened = false;
  }

  if (data.status === 'waiting') {
    appState.isEnvelopeOpened = false;
    appState.hasCelebratedDraw = false;
  }

  // Trigger confetti celebration when transitioning live from waiting -> drawn
  if (previousStatus === 'waiting' && data.status === 'drawn' && !appState.hasCelebratedDraw) {
    appState.hasCelebratedDraw = true;
    launchConfetti();
  }

  renderHeader(data);
  renderCountdownView(data);
  renderPrimaryStage(data);
  renderParticipantLobby(data);
  updateCountdownDigits();

  if (appState.adminPassword && !els.adminDashboardView.classList.contains('hidden')) {
    renderAdminParticipants(data);
    renderAdminControls(data);
  }
}

function renderHeader(data) {
  const { settings } = data;
  document.title = settings.title || "Emel'in Noel Partisi";
  els.partyTitle.textContent = settings.title;

  if (els.partySubtitle) {
    els.partySubtitle.textContent = settings.subtitle || '';
    els.partySubtitle.classList.toggle('hidden', !settings.subtitle);
  }

  const hasDate = Boolean(settings.partyDate);
  const hasLoc = Boolean(settings.location);
  const hasBudget = Boolean(settings.budget);

  els.metaDate.textContent = settings.partyDate || '';
  els.metaLocation.textContent = settings.location || '';
  els.metaBudget.textContent = settings.budget ? `Bütçe: ${settings.budget}` : '';

  els.metaDateWrap.classList.toggle('hidden', !hasDate);
  els.metaLocationWrap.classList.toggle('hidden', !hasLoc);
  els.metaBudgetWrap.classList.toggle('hidden', !hasBudget);

  const sep1 = document.getElementById('meta-sep-1');
  const sep2 = document.getElementById('meta-sep-2');
  if (sep1) sep1.classList.toggle('hidden', !(hasDate && (hasLoc || hasBudget)));
  if (sep2) sep2.classList.toggle('hidden', !(hasLoc && hasBudget));

  const metaContainer = document.getElementById('party-meta');
  if (metaContainer) {
    metaContainer.classList.toggle('hidden', !(hasDate || hasLoc || hasBudget));
  }
}

function renderCountdownView(data) {
  const isDrawn = data.status === 'drawn';
  els.countdownActiveView.classList.toggle('hidden', isDrawn);
  els.countdownDoneView.classList.toggle('hidden', !isDrawn);
  els.pendingMoreAlert.classList.toggle(
    'hidden',
    data.drawPendingReason !== 'need_more_participants'
  );
}

function renderPrimaryStage(data) {
  const isDrawn = data.status === 'drawn';
  const me = data.me;

  els.viewJoin.classList.add('hidden');
  els.viewWaitingPass.classList.add('hidden');
  els.viewPinLogin.classList.add('hidden');
  els.viewRevealStage.classList.add('hidden');

  syncLoginNameOptions(data.participants);

  if (!isDrawn) {
    if (me) {
      els.viewWaitingPass.classList.remove('hidden');
      els.passGreeting.textContent = `Hoş geldin, ${me.name}!`;
      if (me.wishHint) {
        els.passWishText.textContent = me.wishHint;
        els.passWishWrap.classList.remove('hidden');
      } else {
        els.passWishWrap.classList.add('hidden');
      }
    } else if (appState.wantsPinLoginBeforeDraw) {
      els.viewPinLogin.classList.remove('hidden');
      els.loginCardTitle.textContent = 'Giriş Yap';
      els.loginSubmitLabel.textContent = 'Giriş Yap';
      els.backToJoinWrap.classList.remove('hidden');
    } else {
      els.viewJoin.classList.remove('hidden');
    }
    return;
  }

  if (me && me.assignment) {
    els.viewRevealStage.classList.remove('hidden');
    els.envelopeGreeting.textContent = `${me.name}, zarfın hazır!`;
    els.recipientName.textContent = me.assignment.name;

    if (me.assignment.wishHint) {
      els.recipientWishText.textContent = me.assignment.wishHint;
      els.recipientWishWrap.classList.remove('hidden');
    } else {
      els.recipientWishWrap.classList.add('hidden');
    }

    const metaParts = [];
    if (data.settings.budget) metaParts.push(`Bütçe: ${data.settings.budget}`);
    if (data.settings.partyDate) metaParts.push(data.settings.partyDate);
    els.letterpressMeta.textContent = metaParts.join(' · ');
    els.letterpressMeta.classList.toggle('hidden', metaParts.length === 0);

    els.envelopeClosed.classList.toggle('hidden', appState.isEnvelopeOpened);
    els.envelopeOpened.classList.toggle('hidden', !appState.isEnvelopeOpened);
  } else {
    els.viewPinLogin.classList.remove('hidden');
    els.loginCardTitle.textContent = 'Zarfını Aç';
    els.loginSubmitLabel.textContent = 'Zarfımı Aç';
    els.backToJoinWrap.classList.add('hidden');
  }
}

function syncLoginNameOptions(participants) {
  const currentValue = els.loginNameSelect.value;
  const existingNames = Array.from(els.loginNameSelect.options)
    .slice(1)
    .map((opt) => opt.value);
  const newNames = participants.map((p) => p.name);

  const unchanged =
    existingNames.length === newNames.length &&
    existingNames.every((name, idx) => name === newNames[idx]);

  if (unchanged) return;

  els.loginNameSelect.innerHTML = '';
  const placeholder = document.createElement('option');
  placeholder.value = '';
  placeholder.textContent =
    participants.length > 0 ? 'İsmini seç...' : 'Henüz katılımcı yok';
  els.loginNameSelect.appendChild(placeholder);

  for (const p of participants) {
    const opt = document.createElement('option');
    opt.value = p.name;
    opt.textContent = p.name;
    els.loginNameSelect.appendChild(opt);
  }

  if (newNames.includes(currentValue)) {
    els.loginNameSelect.value = currentValue;
  }
}

let lastLobbySignature = '';
function renderParticipantLobby(data) {
  const count = data.participants.length;
  els.participantCountBadge.textContent = `${count}`;

  const meId = data.me?.id || '';
  const signature = `${meId}|${data.participants.map((p) => `${p.id}:${p.name}`).join(',')}`;
  if (signature === lastLobbySignature) return;
  lastLobbySignature = signature;

  els.participantList.innerHTML = '';
  els.emptyLobby.classList.toggle('hidden', count > 0);

  for (const p of data.participants) {
    const li = document.createElement('li');
    const isMe = p.id === meId;
    li.className = isMe ? 'participant-chip is-me' : 'participant-chip';

    const nameSpan = document.createElement('span');
    nameSpan.textContent = p.name;
    li.appendChild(nameSpan);

    if (isMe) {
      const tag = document.createElement('span');
      tag.className = 'participant-me-tag';
      tag.textContent = '(Sen)';
      li.appendChild(tag);
    }

    els.participantList.appendChild(li);
  }
}

/* ==========================================================================
   Live Countdown Tick
   ========================================================================== */

function updateCountdownDigits() {
  const data = appState.data;
  if (!data || data.status === 'drawn' || !data.settings.drawAt) {
    els.countdownSection.classList.remove('urgent');
    return;
  }

  const now = Date.now() + appState.serverOffsetMs;
  const diff = data.settings.drawAt - now;

  if (diff <= 0) {
    els.cdDays.textContent = '00';
    els.cdHours.textContent = '00';
    els.cdMinutes.textContent = '00';
    els.cdSeconds.textContent = '00';
    els.countdownSection.classList.remove('urgent');

    if (!appState.hasTriggeredExpirySync && data.participants.length >= 2) {
      appState.hasTriggeredExpirySync = true;
      // Small jitter avoids thundering herd when all friends watch T=0 together
      setTimeout(() => {
        refreshState().finally(() => {
          setTimeout(() => {
            appState.hasTriggeredExpirySync = false;
          }, 3000);
        });
      }, 250 + Math.random() * 550);
    }
    return;
  }

  appState.hasTriggeredExpirySync = false;
  const totalSeconds = Math.ceil(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  els.cdDays.textContent = pad2(days);
  els.cdHours.textContent = pad2(hours);
  els.cdMinutes.textContent = pad2(minutes);
  els.cdSeconds.textContent = pad2(seconds);

  els.countdownSection.classList.toggle('urgent', totalSeconds <= 60);
}

/* ==========================================================================
   Participant Interactions
   ========================================================================== */

function wirePinToggle(btn, input) {
  btn.addEventListener('click', () => {
    const isPassword = input.type === 'password';
    input.type = isPassword ? 'text' : 'password';
    input.focus();
  });
}

function sanitizeNumericPin(input) {
  input.addEventListener('input', () => {
    input.value = input.value.replace(/\D/g, '').slice(0, 6);
  });
}

wirePinToggle(els.toggleJoinPin, els.joinPin);
wirePinToggle(els.toggleLoginPin, els.loginPin);
sanitizeNumericPin(els.joinPin);
sanitizeNumericPin(els.loginPin);

els.joinForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  hideAlert(els.joinError);

  const name = els.joinName.value.trim();
  const pin = els.joinPin.value.trim();
  const wishHint = els.joinWish.value.trim();

  if (name.length < 2) {
    showAlert(els.joinError, 'Lütfen en az 2 karakterlik geçerli bir isim gir.');
    els.joinName.focus();
    return;
  }
  if (!/^\d{4,6}$/.test(pin)) {
    showAlert(els.joinError, 'Lütfen 4 ile 6 haneli rakamlardan oluşan bir PIN belirle.');
    els.joinPin.focus();
    return;
  }

  els.joinSubmitBtn.disabled = true;
  try {
    const res = await apiRequest('/api/join', {
      method: 'POST',
      body: JSON.stringify({ name, pin, wishHint }),
    });
    saveToken(res.token);
    appState.wantsPinLoginBeforeDraw = false;
    els.joinForm.reset();
    applyState(res.state);
    showToast('Harika! Çekiliş listesine eklendin.');
  } catch (err) {
    showAlert(els.joinError, err.message);
  } finally {
    els.joinSubmitBtn.disabled = false;
  }
});

els.loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  hideAlert(els.loginError);

  const name = els.loginNameSelect.value.trim();
  const pin = els.loginPin.value.trim();

  if (!name) {
    showAlert(els.loginError, 'Lütfen listeden kendi ismini seç.');
    els.loginNameSelect.focus();
    return;
  }
  if (!pin) {
    showAlert(els.loginError, 'Lütfen belirlediğin PIN kodunu gir.');
    els.loginPin.focus();
    return;
  }

  els.loginSubmitBtn.disabled = true;
  try {
    const res = await apiRequest('/api/reveal', {
      method: 'POST',
      body: JSON.stringify({ name, pin }),
    });
    saveToken(res.token);
    appState.wantsPinLoginBeforeDraw = false;
    appState.isEnvelopeOpened = false;
    els.loginPin.value = '';
    applyState(res.state);
    showToast(`Hoş geldin, ${name}!`);
  } catch (err) {
    showAlert(els.loginError, err.message);
  } finally {
    els.loginSubmitBtn.disabled = false;
  }
});

els.switchToLoginBtn.addEventListener('click', () => {
  hideAlert(els.loginError);
  appState.wantsPinLoginBeforeDraw = true;
  if (appState.data) renderPrimaryStage(appState.data);
});

els.switchToJoinBtn.addEventListener('click', () => {
  hideAlert(els.joinError);
  appState.wantsPinLoginBeforeDraw = false;
  if (appState.data) renderPrimaryStage(appState.data);
});

function handleParticipantLogout() {
  saveToken('');
  appState.isEnvelopeOpened = false;
  appState.wantsPinLoginBeforeDraw = false;
  refreshState();
  showToast('Oturum kapatıldı.');
}

els.passLogoutBtn.addEventListener('click', handleParticipantLogout);
els.revealSwitchUserBtn.addEventListener('click', handleParticipantLogout);
els.openedLogoutBtn.addEventListener('click', handleParticipantLogout);

async function copyInviteUrl() {
  const url = `${window.location.origin}${window.location.pathname}`;
  try {
    await navigator.clipboard.writeText(url);
    showToast('Davet linki kopyalandı!');
  } catch {
    prompt('Davet linkini kopyalamak için seç:', url);
  }
}

els.passShareBtn.addEventListener('click', copyInviteUrl);

function openEnvelope() {
  appState.isEnvelopeOpened = true;
  if (appState.data) renderPrimaryStage(appState.data);
  launchConfetti();
}

els.unwrapBtn.addEventListener('click', openEnvelope);
els.envelopeClickTarget.addEventListener('click', openEnvelope);
els.envelopeClickTarget.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    openEnvelope();
  }
});

els.hideCardBtn.addEventListener('click', () => {
  appState.isEnvelopeOpened = false;
  if (appState.data) renderPrimaryStage(appState.data);
  showToast('Zarf tekrar kapatıldı.');
});

/* ==========================================================================
   Host / Admin Panel
   ========================================================================== */

function openAdminModal() {
  els.adminModal.classList.add('open');
  hideAlert(els.adminAuthError);
  hideAlert(els.adminFeedback);
  if (appState.adminPassword) {
    els.adminAuthView.classList.add('hidden');
    els.adminDashboardView.classList.remove('hidden');
    populateAdminForm();
  } else {
    els.adminAuthView.classList.remove('hidden');
    els.adminDashboardView.classList.add('hidden');
    setTimeout(() => els.adminPasswordInput.focus(), 100);
  }
}

function closeAdminModal() {
  els.adminModal.classList.remove('open');
  if (window.location.hash === '#admin') {
    history.replaceState(null, '', window.location.pathname);
  }
}

if (els.openAdminBtn) {
  els.openAdminBtn.addEventListener('click', openAdminModal);
}

// Secret host trigger: tap "Noel Partisi" in top nav or footer 5 times within 2.5s
function attachSecretAdminTrigger(el) {
  if (!el) return;
  let tapCount = 0;
  let resetTimer = null;
  el.addEventListener('click', (e) => {
    tapCount += 1;
    clearTimeout(resetTimer);
    if (tapCount >= 5) {
      e.preventDefault();
      tapCount = 0;
      openAdminModal();
      return;
    }
    resetTimer = setTimeout(() => {
      tapCount = 0;
    }, 2500);
  });
}

attachSecretAdminTrigger(document.getElementById('secret-admin-trigger'));
attachSecretAdminTrigger(document.getElementById('secret-admin-footer'));

els.closeAdminBtn.addEventListener('click', closeAdminModal);
els.adminModal.addEventListener('click', (e) => {
  if (e.target === els.adminModal) closeAdminModal();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && els.adminModal.classList.contains('open')) {
    closeAdminModal();
  }
});

async function adminAction(action, extra = {}) {
  return apiRequest('/api/admin', {
    method: 'POST',
    body: JSON.stringify({
      password: appState.adminPassword,
      action,
      ...extra,
    }),
  });
}

function updateShareLinks() {
  const inviteUrl = `${window.location.origin}${window.location.pathname}`;
  const title = appState.data?.settings?.title || "Emel's Christmas Party";
  const text = `🎄 ${title} yılbaşı hediye çekilişine katıl! İsmini yaz, geri sayım dolunca kime hediye alacağını gizlice gör:\n${inviteUrl}`;
  els.adminWhatsappLink.href = `https://wa.me/?text=${encodeURIComponent(text)}`;
}

function renderStorageBadge(meta) {
  if (!meta) return;
  els.adminStorageBadge.className = `storage-badge ${meta.storageMode}`;
  if (meta.storageMode === 'redis') {
    els.adminStorageBadge.textContent = 'Çevrimiçi Veritabanı Aktif (Upstash Redis — Kalıcı)';
  } else if (meta.storageMode === 'local') {
    els.adminStorageBadge.textContent = 'Yerel Geliştirme Modu (data/party-state.json)';
  } else {
    els.adminStorageBadge.textContent =
      'Uyarı: Vercel üzerinde geçici bellek kullanılıyor! Kalıcı online çekiliş için Vercel → Storage → Upstash Redis bağlayın.';
  }
}

function populateAdminForm() {
  const data = appState.data;
  if (!data) return;
  els.admTitle.value = data.settings.title || '';
  els.admSubtitle.value = data.settings.subtitle || '';
  els.admPartyDate.value = data.settings.partyDate || '';
  els.admLocation.value = data.settings.location || '';
  els.admBudget.value = data.settings.budget || '';
  if (data.settings.drawAt) {
    els.admDrawAt.value = toDateTimeLocalValue(data.settings.drawAt);
  }
  updateShareLinks();
  renderAdminControls(data);
  renderAdminParticipants(data);
}

function renderAdminControls(data) {
  const isDrawn = data.status === 'drawn';
  els.adminDrawNowBtn.disabled = isDrawn || data.participants.length < 2;
  els.adminResetDrawBtn.disabled = !isDrawn;
}

function renderAdminParticipants(data) {
  els.adminCount.textContent = String(data.participants.length);
  els.adminParticipantList.innerHTML = '';

  if (data.participants.length === 0) {
    const emptyLi = document.createElement('li');
    emptyLi.className = 'field-hint';
    emptyLi.textContent = 'Henüz kayıtlı katılımcı yok.';
    els.adminParticipantList.appendChild(emptyLi);
    return;
  }

  for (const p of data.participants) {
    const li = document.createElement('li');
    li.className = 'admin-participant-row';

    const nameEl = document.createElement('span');
    nameEl.className = 'admin-participant-name';
    nameEl.textContent = p.name;
    li.appendChild(nameEl);

    const actions = document.createElement('div');
    actions.className = 'admin-participant-actions';

    const resetPinBtn = document.createElement('button');
    resetPinBtn.type = 'button';
    resetPinBtn.className = 'btn btn-secondary btn-sm';
    resetPinBtn.textContent = 'PIN Yenile';
    resetPinBtn.addEventListener('click', async () => {
      try {
        const res = await adminAction('resetPin', { participantId: p.id });
        showAlert(els.adminFeedback, res.message, 'success');
        applyState(res.state);
      } catch (err) {
        showAlert(els.adminFeedback, err.message, 'error');
      }
    });
    actions.appendChild(resetPinBtn);

    if (data.status === 'waiting') {
      const removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'btn btn-danger btn-sm';
      removeBtn.textContent = 'Sil';
      removeBtn.addEventListener('click', async () => {
        if (!confirm(`${p.name} listeden kaldırılsın mı?`)) return;
        try {
          const res = await adminAction('removeParticipant', { participantId: p.id });
          showAlert(els.adminFeedback, res.message, 'success');
          applyState(res.state);
        } catch (err) {
          showAlert(els.adminFeedback, err.message, 'error');
        }
      });
      actions.appendChild(removeBtn);
    }

    li.appendChild(actions);
    els.adminParticipantList.appendChild(li);
  }
}

els.adminLoginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  hideAlert(els.adminAuthError);

  const candidate = els.adminPasswordInput.value;
  try {
    const res = await apiRequest('/api/admin', {
      method: 'POST',
      body: JSON.stringify({ password: candidate, action: 'login' }),
    });
    appState.adminPassword = candidate;
    appState.adminMeta = {
      storageMode: res.storageMode,
      usingDefaultPassword: res.usingDefaultPassword,
    };
    els.adminPasswordInput.value = '';
    applyState(res.state);
    renderStorageBadge(appState.adminMeta);
    els.adminAuthView.classList.add('hidden');
    els.adminDashboardView.classList.remove('hidden');
    populateAdminForm();
  } catch (err) {
    showAlert(els.adminAuthError, err.message, 'error');
  }
});

els.adminCopyLinkBtn.addEventListener('click', copyInviteUrl);

document.querySelectorAll('.preset-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const preset = btn.dataset.preset;
    const target = new Date();
    if (preset === '5m') {
      target.setMinutes(target.getMinutes() + 5);
    } else if (preset === '1h') {
      target.setHours(target.getHours() + 1);
    } else if (preset === 'tonight') {
      target.setHours(21, 0, 0, 0);
      if (target.getTime() <= Date.now()) {
        target.setDate(target.getDate() + 1);
      }
    } else if (preset === 'tomorrow') {
      target.setDate(target.getDate() + 1);
      target.setHours(20, 0, 0, 0);
    }
    els.admDrawAt.value = toDateTimeLocalValue(target.getTime());
  });
});

els.adminSettingsForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  hideAlert(els.adminFeedback);

  const drawAtDate = new Date(els.admDrawAt.value);
  if (Number.isNaN(drawAtDate.getTime())) {
    showAlert(els.adminFeedback, 'Lütfen geçerli bir çekiliş tarih ve saati seçin.', 'error');
    return;
  }

  try {
    const res = await adminAction('updateSettings', {
      title: els.admTitle.value.trim(),
      subtitle: els.admSubtitle.value.trim(),
      partyDate: els.admPartyDate.value.trim(),
      location: els.admLocation.value.trim(),
      budget: els.admBudget.value.trim(),
      drawAt: drawAtDate.getTime(),
    });
    applyState(res.state);
    populateAdminForm();
    showAlert(els.adminFeedback, res.message, 'success');
    showToast('Parti ayarları kaydedildi.');
  } catch (err) {
    showAlert(els.adminFeedback, err.message, 'error');
  }
});

els.adminDrawNowBtn.addEventListener('click', async () => {
  hideAlert(els.adminFeedback);
  if (!confirm('Çekiliş şimdi başlatılsın mı? Tüm katılımcılar için gizli eşleşmeler oluşturulacak.')) {
    return;
  }
  try {
    const res = await adminAction('drawNow');
    applyState(res.state);
    populateAdminForm();
    showAlert(els.adminFeedback, res.message, 'success');
    showToast('Çekiliş tamamlandı!');
    launchConfetti();
  } catch (err) {
    showAlert(els.adminFeedback, err.message, 'error');
  }
});

els.adminResetDrawBtn.addEventListener('click', async () => {
  hideAlert(els.adminFeedback);
  if (!confirm('Mevcut eşleşmeler silinip çekiliş tekrar bekleme moduna alınsın mı?')) {
    return;
  }
  try {
    const res = await adminAction('resetDraw');
    applyState(res.state);
    populateAdminForm();
    showAlert(els.adminFeedback, res.message, 'success');
    showToast('Çekiliş sıfırlandı.');
  } catch (err) {
    showAlert(els.adminFeedback, err.message, 'error');
  }
});

els.adminClearAllBtn.addEventListener('click', async () => {
  hideAlert(els.adminFeedback);
  if (!confirm('DİKKAT: Tüm katılımcılar ve çekiliş tamamen silinecek. Emin misin?')) {
    return;
  }
  try {
    const res = await adminAction('clearAll');
    saveToken('');
    applyState(res.state);
    populateAdminForm();
    showAlert(els.adminFeedback, res.message, 'success');
    showToast('Katılımcı listesi temizlendi.');
  } catch (err) {
    showAlert(els.adminFeedback, err.message, 'error');
  }
});

/* ==========================================================================
   Ambient Snowfall & Celebration Confetti
   ========================================================================== */

function initSnowfall() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const canvas = document.getElementById('snow-canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let width = 0;
  let height = 0;
  let flakes = [];

  function resize() {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
    const count = Math.min(68, Math.max(26, Math.floor(width / 22)));
    flakes = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 0.9 + Math.random() * 2.1,
      speedY: 0.25 + Math.random() * 0.55,
      drift: (Math.random() - 0.5) * 0.35,
      phase: Math.random() * Math.PI * 2,
      opacity: 0.14 + Math.random() * 0.34,
    }));
  }

  resize();
  window.addEventListener('resize', resize);

  function tick() {
    if (!document.hidden) {
      ctx.clearRect(0, 0, width, height);
      for (const f of flakes) {
        f.phase += 0.012;
        f.y += f.speedY;
        f.x += f.drift + Math.sin(f.phase) * 0.22;
        if (f.y > height + 8) {
          f.y = -8;
          f.x = Math.random() * width;
        }
        if (f.x > width + 8) f.x = -8;
        if (f.x < -8) f.x = width + 8;

        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(217, 45, 62, ${f.opacity * 0.35})`;
        ctx.fill();
      }
    }
    requestAnimationFrame(tick);
  }

  requestAnimationFrame(tick);
}

let confettiRunning = false;
function launchConfetti() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (confettiRunning) return;

  const canvas = document.getElementById('confetti-canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  confettiRunning = true;
  const width = (canvas.width = window.innerWidth);
  const height = (canvas.height = window.innerHeight);

  const colors = ['#d6b26e', '#e9ca8c', '#b62a3c', '#f7f3ea', '#58b88a'];
  const particles = Array.from({ length: 85 }, () => {
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.4;
    const speed = 5 + Math.random() * 8;
    return {
      x: width * (0.25 + Math.random() * 0.5),
      y: height * 0.42,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 2,
      size: 4 + Math.random() * 5,
      color: colors[Math.floor(Math.random() * colors.length)],
      rotation: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.22,
      life: 1,
    };
  });

  function frame() {
    ctx.clearRect(0, 0, width, height);
    let alive = 0;
    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.22;
      p.vx *= 0.99;
      p.rotation += p.vRot;
      p.life -= 0.011;

      if (p.life > 0 && p.y < height + 20) {
        alive++;
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
        ctx.restore();
      }
    }

    if (alive > 0) {
      requestAnimationFrame(frame);
    } else {
      ctx.clearRect(0, 0, width, height);
      confettiRunning = false;
    }
  }

  requestAnimationFrame(frame);
}

/* ==========================================================================
   B7 Scroll Reveals & B11 Word-by-Word Tagline Reveal
   ========================================================================== */

function initScrollEffects() {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // B7: Scroll reveals (once)
  const revealEls = document.querySelectorAll('.scroll-reveal');
  if (reducedMotion || !('IntersectionObserver' in window)) {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  } else {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.12 }
    );
    revealEls.forEach((el) => observer.observe(el));
  }

  // B11: Word-by-word tagline illumination on scroll (rAF-throttled)
  const taglineEl = document.getElementById('tagline-reveal');
  if (!taglineEl) return;

  const words = taglineEl.textContent.trim().split(/\s+/);
  taglineEl.textContent = '';
  const spans = words.map((word) => {
    const span = document.createElement('span');
    span.className = reducedMotion ? 'reveal-word is-lit' : 'reveal-word';
    span.textContent = word;
    taglineEl.appendChild(span);
    return span;
  });

  if (reducedMotion) return;

  let rafPending = false;
  function updateTagline() {
    rafPending = false;
    const rect = taglineEl.getBoundingClientRect();
    const vh = window.innerHeight || 800;
    // Progress from 0 (when element enters bottom 92% of viewport) to 1 (at 42% of viewport)
    const start = vh * 0.92;
    const end = vh * 0.42;
    const progress = Math.min(1, Math.max(0, (start - rect.top) / (start - end)));
    const litCount = Math.floor(progress * (spans.length + 1));
    for (let i = 0; i < spans.length; i++) {
      spans[i].classList.toggle('is-lit', i < litCount);
    }
  }

  function onScroll() {
    if (!rafPending) {
      rafPending = true;
      requestAnimationFrame(updateTagline);
    }
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  updateTagline();
}

/* ==========================================================================
   Bootstrap
   ========================================================================== */

initSnowfall();
initScrollEffects();
refreshState();
setInterval(updateCountdownDigits, 250);
setInterval(() => {
  if (!document.hidden) refreshState();
}, 5000);

if (window.location.hash === '#admin') {
  openAdminModal();
}
