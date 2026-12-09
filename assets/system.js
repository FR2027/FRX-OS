/* FRX OS · system UI: shell, lock, auth, nav gestures, shade, recents, power, calls */
(function () {
  const FRX = window.FRX;
  const $ = (id) => document.getElementById(id);
  let activeApp = null;
  FRX.locked = true;
  FRX.shadeOpen = false;
  FRX._returnToLock = false;
  const screenRec = { active: false, recorder: null, chunks: [], stream: null };
  async function toggleScreenRec() {
    if (screenRec.active) {
      if (screenRec.recorder && screenRec.recorder.state !== 'inactive') screenRec.recorder.stop();
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) { FRX.toast('此瀏覽器不支援螢幕錄影', 'warning'); return; }
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
      screenRec.stream = stream; screenRec.chunks = [];
      const mime = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'].find((m) => window.MediaRecorder && MediaRecorder.isTypeSupported(m));
      const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
      screenRec.recorder = rec;
      rec.ondataavailable = (e) => { if (e.data && e.data.size) screenRec.chunks.push(e.data); };
      rec.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        screenRec.active = false;
        const blob = new Blob(screenRec.chunks, { type: rec.mimeType || 'video/webm' });
        if (blob.size) {
          const id = FRX.uid('media');
          FRX.state.photos.unshift({ id, mode: '螢幕錄影', kind: 'video', thumb: '', date: Date.now(), favorite: false, zoom: '1.0x' });
          await FRX.mediaPut(id, blob);
          FRX.save();
          FRX.notify('gallery', '螢幕錄影已儲存', '影片已存入相簿');
        }
        const pill = document.getElementById('screen-rec-pill');
        if (pill) pill.remove();
        FRX.renderQsTiles();
      };
      stream.getVideoTracks()[0].addEventListener('ended', () => { if (screenRec.recorder && screenRec.recorder.state !== 'inactive') screenRec.recorder.stop(); });
      rec.start();
      screenRec.active = true;
      FRX.toggleShade(false);
      const pill = FRX.el('div', { id: 'screen-rec-pill', class: 'screen-rec-pill' }, '<span class="dot"></span><span>螢幕錄影中</span><button id="screen-rec-stop">停止</button>');
      $('os').appendChild(pill);
      pill.querySelector('#screen-rec-stop').onclick = () => { if (screenRec.recorder && screenRec.recorder.state !== 'inactive') screenRec.recorder.stop(); };
      FRX.sound('notify');
    } catch (e) { FRX.toast('已取消螢幕錄影', 'info'); }
  }

  /* ================================ MOUNT ================================ */
  FRX.mountOS = function (fresh) {
    FRX.boot.hideStages();
    $('os').classList.remove('hidden');
    FRX.applyTheme();
    FRX.renderHome();
    FRX.renderDrawer();
    FRX.state.music.playing = false;
    FRX.renderStatusBar();
    FRX.renderNavBar();
    FRX.renderNotifications();
    FRX.renderLock();
    FRX.hydrateStaticIcons();
    if (fresh) {
      $('lock-screen').classList.add('hidden');
      FRX.showSetup();
    } else {
      FRX.showLock();
    }
    FRX.state.lastBootAt = Date.now();
    FRX.state.bootCount = (FRX.state.bootCount || 0) + 1;
    if (!fresh) FRX.saveNow(true);
  };

  FRX.setImmersive = function (on) {
    const os = $('os');
    if (!os) return;
    os.classList.toggle('immersive', !!on);
    const win = $('app-window');
    if (win) win.classList.toggle('immersive', !!on);
  };

  FRX.hydrateStaticIcons = function () {
    hydrateIcons(document);
    // dynamic static buttons that need content
    const lf = $('lock-flash'), lc = $('lock-cam'), ld = $('lock-dialer'), le = $('lock-emergency');
    if (lf) lf.innerHTML = iconSvg('flashlight');
    if (lc) lc.innerHTML = iconSvg('camera');
    if (ld) ld.innerHTML = iconSvg('phone');
    if (le) le.innerHTML = iconSvg('emergency');
    if ($('lock-fingerprint')) $('lock-fingerprint').innerHTML = iconSvg('fingerprint');
  };

  /* ================================ SETUP ================================ */
  FRX.showSetup = function () {
    const st = $('stage-setup');
    if (!st) return;
    FRX.boot.showStage('stage-setup');
    $('setup-name').value = FRX.state.device.name;
    $('setup-owner').value = FRX.state.device.owner;
    $('setup-lock-method').value = FRX.state.security.method;
    $('setup-secret').value = FRX.state.security.method === 'pattern' ? '1236' : (FRX.state.security.pin || '1234');
    $('setup-nav').value = FRX.state.nav;
    $('setup-boot').value = FRX.boot.pace;
    const method = $('setup-lock-method');
    const row = $('setup-secret-row');
    const sync = () => row.classList.toggle('hidden', method.value === 'none');
    method.onchange = sync; sync();
  };

  document.addEventListener('click', (e) => {
    if (e.target && e.target.id === 'setup-done') {
      const method = $('setup-lock-method').value;
      const secret = $('setup-secret').value.trim();
      const st = FRX.state;
      st.device.name = $('setup-name').value.trim() || 'FRX One Ultra';
      st.device.owner = $('setup-owner').value.trim() || 'RYFN888';
      st.security.method = method;
      if (method === 'pin') st.security.pin = /^\d{4,6}$/.test(secret) ? secret : '1234';
      else if (method === 'password') st.security.password = secret || 'frxos';
      else if (method === 'pattern') st.security.pattern = secret.split('').map(Number).filter((n) => n >= 1 && n <= 9).slice(0, 9);
      if (method === 'pattern' && st.security.pattern.length < 4) st.security.pattern = [1, 2, 3, 6];
      st.nav = $('setup-nav').value;
      st.bootPace = $('setup-boot').value;
      FRX.boot.pace = st.bootPace;
      st.onboarded = true;
      FRX.saveNow(true);
      FRX.boot.hideStages();
      FRX.showLock();
      FRX.renderHome();
      FRX.toast('裝置設定完成', 'check');
    }
  });

  /* ============================== STATUS BAR ============================= */
  FRX.renderStatusBar = function () {
    const st = FRX.state;
    const setVis = (id, vis) => { const el = $(id); if (el) el.classList.toggle('hidden', !vis); };
    setVis('sb-wifi', !st.airplane && st.wifi);
    setVis('sb-airplane', st.airplane);
    setVis('sb-bt', !st.airplane && st.bluetooth);
    setVis('sb-location', st.location);
    setVis('sb-alarm', st.alarms.some((a) => a.enabled));
    const signal = $('sb-signal');
    if (signal) signal.classList.toggle('hidden', st.airplane);
    const bat = $('sb-battery');
    if (bat) {
      const lvl = Math.round(FRX.battery.level);
      bat.classList.toggle('low', lvl <= 20);
      bat.innerHTML = `<span class="bat-shell"><span class="bat-fill" style="width:${lvl}%;${FRX.battery.charging ? 'background:#3ddc84' : ''}"></span></span><span>${lvl}%</span>`;
    }
    FRX.renderStatusNotifIcons();
  };
  FRX.renderStatusNotifIcons = function () {
    const host = $('sb-notif-icons');
    if (!host) return;
    const seen = new Set();
    const icons = [];
    FRX.state.notifications.forEach((n) => {
      if (seen.has(n.app) || icons.length >= 3) return;
      seen.add(n.app);
      const app = FRX.getApp(n.app);
      icons.push(iconSvg(app ? app.icon : 'info'));
    });
    host.innerHTML = icons.join('');
  };

  FRX._privacy = {};
  FRX.setPrivacy = function (type, on) {
    FRX._privacy = FRX._privacy || {};
    FRX._privacy[type] = !!on;
    const host = $('sb-privacy');
    if (!host) return;
    const active = Object.keys(FRX._privacy).filter((k) => FRX._privacy[k]);
    if (!active.length) { host.classList.add('hidden'); host.innerHTML = ''; return; }
    host.classList.remove('hidden');
    host.innerHTML = `<span class="privacy-dot"></span>` + active.map((k) => iconSvg(k === 'mic' ? 'mic' : 'camera')).join('');
  };

  /* ================================ LOCK ================================= */
  FRX.renderLock = function () {
    const st = FRX.state;
    const lc = $('lock-clock');
    if (lc) lc.textContent = FRX.fmtTime();
    const ld = $('lock-date');
    if (ld) ld.textContent = FRX.fmtDate();
    const chips = $('lock-chips');
    if (chips) {
      const items = [];
      if (st.wifi) items.push(`<span class="chip">${iconSvg('wifi')} Wi-Fi</span>`);
      if (st.bluetooth) items.push(`<span class="chip">${iconSvg('bluetooth')} 藍牙</span>`);
      items.push(`<span class="chip">${iconSvg('saver')} ${Math.round(FRX.battery.level)}%</span>`);
      chips.innerHTML = items.join('');
    }
    const notifs = $('lock-notifs');
    if (notifs) {
      notifs.innerHTML = st.notifications.slice(0, 3).map((n) => {
        const app = FRX.getApp(n.app);
        return `<div class="lock-notif"><div class="lock-notif-head">${iconSvg(app ? app.icon : 'info')}<span>${FRX.esc(app ? app.name : 'FRX')}</span><span style="margin-left:auto">${FRX.notifyTime(n.time)}</span></div><div class="lock-notif-title">${FRX.esc(n.title)}</div><div class="lock-notif-body">${FRX.esc(n.body)}</div></div>`;
      }).join('');
    }
    const media = $('lock-media');
    if (media) {
      if (st.music.playing) {
        media.classList.remove('hidden');
        const t = FRX.MUSIC_TRACKS ? FRX.MUSIC_TRACKS[st.music.track % FRX.MUSIC_TRACKS.length] : { title: 'Quantum Horizon', artist: 'FRX Sound Lab' };
        media.innerHTML = `<div class="lm-art">${iconSvg('music')}</div><div class="lm-info"><div class="lm-title">${FRX.esc(t.title)}</div><div class="lm-sub">${FRX.esc(t.artist)}</div></div><button id="lock-media-toggle">${iconSvg('pause')}</button>`;
        $('lock-media-toggle').onclick = () => FRX.toggleMusic();
      } else media.classList.add('hidden');
    }
  };

  FRX.showLock = function () {
    FRX.locked = true;
    const ls = $('lock-screen');
    if (!ls) return;
    const osEl = $('os');
    if (osEl) osEl.classList.add('lock-active');
    ls.classList.remove('hidden', 'dismissed');
    ls.style.transform = '';
    $('lock-main').classList.remove('hidden');
    $('lock-auth').classList.add('hidden');
    FRX.closeShadeIfOpen();
    FRX.renderLock();
    document.querySelectorAll('.pin-dot').forEach((d) => d.classList.remove('filled', 'error'));
    FRX._pinBuffer = '';
    FRX._patternSel = [];
    const pi = $('password-input'); if (pi) pi.value = '';
    const err = $('auth-error'); if (err) err.textContent = '';
  };

  FRX.hideLock = function () {
    const ls = $('lock-screen');
    if (!ls) return;
    ls.classList.add('dismissed');
    setTimeout(() => ls.classList.add('hidden'), 380);
    const osEl = $('os');
    if (osEl) osEl.classList.remove('lock-active');
    FRX.locked = false;
  };

  FRX.beginUnlock = function () {
    const method = FRX.state.security.method;
    if (method === 'none') { FRX.unlockSuccess(); return; }
    const auth = $('lock-auth');
    auth.classList.remove('hidden');
    $('lock-main').classList.add('hidden');
    const pin = $('auth-pin'), pat = $('auth-pattern'), pwd = $('auth-password');
    pin.classList.add('hidden'); pat.classList.add('hidden'); pwd.classList.add('hidden');
    const title = $('auth-title');
    if (method === 'pin') { pin.classList.remove('hidden'); title.textContent = '請輸入 PIN 碼'; FRX.buildPinPad(); }
    else if (method === 'pattern') { pat.classList.remove('hidden'); title.textContent = '繪製解鎖圖形'; FRX.buildPatternPad(); }
    else { pwd.classList.remove('hidden'); title.textContent = '請輸入密碼'; setTimeout(() => $('password-input').focus(), 120); }
    FRX.sound('tap');
  };

  FRX.cancelAuth = function () {
    $('lock-auth').classList.add('hidden');
    $('lock-main').classList.remove('hidden');
    FRX._pinBuffer = '';
    FRX._patternSel = [];
    const err = $('auth-error'); if (err) err.textContent = '';
  };

  FRX.authFail = function (msg) {
    if (FRX._lockoutUntil && Date.now() < FRX._lockoutUntil) return;
    FRX._failCount = (FRX._failCount || 0) + 1;
    const err = $('auth-error');
    let text = msg || '解鎖失敗，請再試一次';
    if (FRX._failCount >= 5) {
      FRX._lockoutUntil = Date.now() + 30000;
      FRX._failCount = 0;
      startLockout();
      text = '嘗試次數過多，請 30 秒後再試';
    }
    if (err) err.textContent = text;
    FRX.sound('error'); FRX.vibrate([22, 40, 22]);
    const panel = $('lock-auth');
    if (panel) { panel.classList.remove('shake'); void panel.offsetWidth; panel.classList.add('shake'); }
    document.querySelectorAll('.pin-dot').forEach((d) => { d.classList.add('error'); });
    setTimeout(() => {
      document.querySelectorAll('.pin-dot').forEach((d) => { d.classList.remove('filled', 'error'); });
      FRX._pinBuffer = '';
      FRX._patternSel = [];
      document.querySelectorAll('.pattern-node').forEach((n) => n.classList.remove('active'));
    }, 480);
  };

  function startLockout() {
    clearInterval(FRX._lockoutTimer);
    const panel = $('lock-auth');
    if (panel) panel.classList.add('locked-out');
    FRX._lockoutTimer = setInterval(() => {
      const left = Math.ceil((FRX._lockoutUntil - Date.now()) / 1000);
      const err = $('auth-error');
      if (left <= 0) {
        clearInterval(FRX._lockoutTimer);
        if (err) err.textContent = '';
        if (panel) panel.classList.remove('locked-out');
        return;
      }
      if (err) err.textContent = `嘗試次數過多，請 ${left} 秒後再試`;
    }, 500);
  }

  FRX.unlockSuccess = function () {
    FRX.sound('unlock');
    FRX._failCount = 0;
    FRX._lockoutUntil = 0;
    clearInterval(FRX._lockoutTimer);
    const panel = $('lock-auth');
    if (panel) panel.classList.remove('locked-out');
    FRX.hideLock();
    $('lock-auth').classList.add('hidden');
    $('lock-main').classList.remove('hidden');
    FRX._returnToLock = false;
    FRX.save();
  };

  /* -------- PIN pad -------- */
  FRX.buildPinPad = function () {
    const dots = $('pin-dots'), pad = $('pin-keypad');
    if (!dots || !pad) return;
    const len = (FRX.state.security.pin || '1234').length || 4;
    dots.innerHTML = Array.from({ length: len }, () => '<span class="pin-dot"></span>').join('');
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'];
    pad.innerHTML = keys.map((k) => {
      if (k === '') return '<div class="pin-key blank"></div>';
      if (k === 'del') return `<button class="pin-key delete" data-pin="del">${iconSvg('back')}</button>`;
      return `<button class="pin-key" data-pin="${k}">${k}<small>${['', 'ABC', 'DEF', 'GHI', 'JKL', 'MNO', 'PQRS', 'TUV', 'WXYZ'][+k] || ''}</small></button>`;
    }).join('');
    pad.querySelectorAll('[data-pin]').forEach((b) => b.addEventListener('click', () => FRX.pinPress(b.dataset.pin)));
  };
  FRX.pinPress = function (k) {
    const max = (FRX.state.security.pin || '1234').length || 4;
    if (k === 'del') { FRX._pinBuffer = (FRX._pinBuffer || '').slice(0, -1); FRX.sound('tap'); }
    else if ((FRX._pinBuffer || '').length < max) { FRX._pinBuffer = (FRX._pinBuffer || '') + k; FRX.sound('tap'); }
    const dots = document.querySelectorAll('.pin-dot');
    dots.forEach((d, i) => d.classList.toggle('filled', i < (FRX._pinBuffer || '').length));
    if ((FRX._pinBuffer || '').length === max) {
      setTimeout(() => {
        if (FRX._pinBuffer === FRX.state.security.pin) FRX.unlockSuccess();
        else FRX.authFail('PIN 碼錯誤');
      }, 160);
    }
  };

  /* -------- Pattern -------- */
  FRX.buildPatternPad = function () {
    const host = $('pattern-dots');
    if (!host) return;
    FRX._patternSel = [];
    host.innerHTML = Array.from({ length: 9 }, (_, i) => `<button class="pattern-node" data-node="${i + 1}"></button>`).join('');
    host.querySelectorAll('.pattern-node').forEach((n) => n.addEventListener('click', () => FRX.patternPress(+n.dataset.node, n)));
    const reset = $('pattern-reset');
    if (reset) reset.onclick = () => { FRX._patternSel = []; host.querySelectorAll('.pattern-node').forEach((n) => n.classList.remove('active')); };
  };
  FRX.patternPress = function (n, el) {
    if (!FRX._patternSel) FRX._patternSel = [];
    if (FRX._patternSel.includes(n)) return;
    FRX._patternSel.push(n); el.classList.add('active'); FRX.sound('tap');
    if (FRX._patternSel.length >= 4) {
      const stored = FRX.state.security.pattern || [];
      const sel = FRX._patternSel;
      if (sel.length >= stored.length) {
        if (sel.slice(0, stored.length).join(',') === stored.join(',')) setTimeout(() => FRX.unlockSuccess(), 180);
        else setTimeout(() => FRX.authFail('圖形錯誤'), 180);
      }
    }
  };

  document.addEventListener('click', (e) => {
    if (e.target.closest('#auth-cancel')) { FRX.cancelAuth(); return; }
    if (e.target.closest('#password-submit')) {
      const v = $('password-input').value;
      if (v === FRX.state.security.password) FRX.unlockSuccess();
      else { FRX.authFail('密碼錯誤'); $('password-input').value = ''; }
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && document.activeElement && document.activeElement.id === 'password-input') $('password-submit').click();
  });

  /* -------- Fingerprint (press & hold) -------- */
  (function () {
    const btn = $('lock-fingerprint');
    if (!btn) return;
    let t = null;
    const start = () => {
      if ($('lock-auth').classList.contains('hidden') === false) return;
      btn.style.background = 'rgba(79,195,247,.35)';
      t = setTimeout(() => { btn.style.background = ''; FRX.unlockSuccess(); }, 650);
    };
    const end = () => { clearTimeout(t); btn.style.background = ''; };
    btn.addEventListener('pointerdown', start);
    btn.addEventListener('pointerup', end);
    btn.addEventListener('pointerleave', end);
  })();

  /* -------- Lock swipe up -------- */
  (function () {
    const ls = $('lock-screen');
    if (!ls) return;
    let y0 = null;
    ls.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button')) return;
      y0 = e.clientY;
    });
    ls.addEventListener('pointerup', (e) => {
      if (y0 === null) return;
      const dy = y0 - e.clientY;
      y0 = null;
      if (dy > 40 && $('lock-main').classList.contains('hidden') === false) FRX.beginUnlock();
    });
  })();

  /* -------- Lock quick actions -------- */
  document.addEventListener('click', (e) => {
    if (e.target.closest('#lock-cam')) {
      FRX._returnToLock = true;
      $('lock-screen').classList.add('hidden');
      $('os').classList.remove('lock-active');
      FRX.openApp('camera');
    }
    if (e.target.closest('#lock-dialer')) {
      FRX._returnToLock = true;
      $('lock-screen').classList.add('hidden');
      $('os').classList.remove('lock-active');
      FRX.openApp('phone');
    }
    if (e.target.closest('#lock-flash')) {
      FRX.toggleTorch();
      const b = $('lock-flash');
      if (b) b.classList.toggle('active', FRX.state.torch);
    }
    if (e.target.closest('#lock-emergency') || e.target.closest('#lock-emergency-text')) {
      FRX.startCall('緊急電話', '112', true);
    }
    if (e.target.closest('#lock-hint')) FRX.beginUnlock();
  });

  FRX.lockDevice = function () {
    if (FRX.locked) { FRX.showLock(); return; }
    FRX.sound('lock');
    FRX.closeShadeIfOpen();
    $('power-menu').classList.add('hidden');
    FRX.showLock();
    FRX.save();
  };

  FRX.toggleTorch = function () {
    const st = FRX.state;
    st.torch = !st.torch;
    const ov = $('torch-overlay');
    if (ov) ov.classList.toggle('hidden', !st.torch);
    FRX.save();
    FRX.toast(st.torch ? '手電筒已開啟' : '手電筒已關閉', 'flashlight');
  };

  /* ================================ APPS ================================= */
  FRX.openApp = function (id, params) {
    const app = FRX.getApp(id);
    if (!app) return;
    if (!FRX.state.installed.includes(id) && !app.coreApp) { FRX.toast('此應用程式尚未安裝', 'info'); return; }
    FRX.closeDrawer();
    FRX.closeShadeIfOpen();
    FRX.hideRecents();
    if (activeApp) {
      if (activeApp.id === id) return;
      if (activeApp.cleanup) { try { activeApp.cleanup(); } catch (e) {} }
    }
    const win = $('app-window');
    clearTimeout(FRX._closeTimer);
    win.classList.remove('hidden', 'app-closing');
    win.innerHTML = '';
    win.classList.remove('app-opening');
    const rect = win.getBoundingClientRect();
    const src = document.querySelector(`.app-node[data-app="${id}"] .icon-wrap`);
    if (src && rect.width) {
      const ir = src.getBoundingClientRect();
      win.style.transformOrigin = `${((ir.left + ir.width / 2 - rect.left) / rect.width) * 100}% ${((ir.top + ir.height / 2 - rect.top) / rect.height) * 100}%`;
    } else win.style.transformOrigin = '50% 62%';
    void win.offsetWidth;
    win.classList.add('app-opening');
    const root = FRX.el('div', { class: 'app' });
    win.appendChild(root);
    FRX._appBack = null;
    let cleanup = null;
    try { cleanup = app.component(root, params || {}); } catch (e) { console.error('FRX app error', id, e); root.innerHTML = `<div class="empty">${iconSvg('warning')}<div>應用程式發生錯誤</div></div>`; }
    activeApp = { id, cleanup };
    FRX.activeAppId = id;
    FRX.state.recents = [id, ...FRX.state.recents.filter((x) => x !== id)].slice(0, 12);
    FRX.save();
    FRX.renderNavBar();
  };
  FRX.closeApp = function () {
    if (!activeApp) { FRX.goHome(); return; }
    if (FRX._appBack && FRX._appBack() === true) return;
    if (activeApp.cleanup) { try { activeApp.cleanup(); } catch (e) {} }
    activeApp = null;
    FRX.activeAppId = null;
    FRX._appBack = null;
    const win = $('app-window');
    win.classList.remove('app-opening');
    win.classList.add('app-closing');
    clearTimeout(FRX._closeTimer);
    FRX._closeTimer = setTimeout(() => {
      win.classList.add('hidden');
      win.classList.remove('app-closing');
      win.innerHTML = '';
    }, 170);
    if (FRX.locked) {
      $('lock-screen').classList.remove('hidden', 'dismissed');
      const osEl = $('os');
      if (osEl) osEl.classList.add('lock-active');
      FRX.renderLock();
    }
    FRX.save();
    FRX.renderNavBar();
  };
  FRX.goHome = function () {
    if (activeApp) FRX.closeApp();
    if (FRX.locked) FRX.showLock();
    FRX.hideRecents();
    FRX.closeDrawer();
    FRX.closeShadeIfOpen();
    FRX.renderHome();
  };
  FRX.back = function () {
    if (FRX.shadeOpen) { FRX.toggleShade(false); return; }
    if (!$('recents').classList.contains('hidden')) { FRX.hideRecents(); return; }
    if (!$('app-drawer').classList.contains('closed')) { FRX.closeDrawer(); return; }
    if (!$('lock-auth').classList.contains('hidden')) { FRX.cancelAuth(); return; }
    if ($('power-menu') && !$('power-menu').classList.contains('hidden')) { $('power-menu').classList.add('hidden'); return; }
    if (activeApp) { FRX.closeApp(); return; }
    if (FRX.locked) return;
    FRX.goHome();
  };

  /* =============================== RECENTS =============================== */
  FRX.showRecents = function () {
    const host = $('recents-row');
    if (!host) return;
    const items = FRX.state.recents.map((id) => FRX.getApp(id)).filter(Boolean);
    host.innerHTML = items.length ? items.map((a) => `
      <div class="recent-card" data-app="${a.id}">
        <div class="rc-head">${appIconSvg(a)}<span>${FRX.esc(a.name)}</span><button class="rc-close" data-close="${a.id}">${iconSvg('close')}</button></div>
        <div class="rc-body"><div class="rc-preview">${appIconSvg(a)}</div><span>${FRX.esc(a.categoryLabel || '應用程式')}</span></div>
      </div>`).join('') : `<div class="empty" style="margin:auto">${iconSvg('recents')}<div>沒有最近使用的應用程式</div></div>`;
    $('recents').classList.remove('hidden');
    host.querySelectorAll('.recent-card').forEach((card) => {
      card.addEventListener('click', (e) => {
        if (e.target.closest('[data-close]')) {
          const id = e.target.closest('[data-close]').dataset.close;
          FRX.state.recents = FRX.state.recents.filter((x) => x !== id);
          FRX.save(); FRX.showRecents();
          return;
        }
        FRX.hideRecents(); FRX.openApp(card.dataset.app);
      });
    });
  };
  FRX.hideRecents = function () { const r = $('recents'); if (r) r.classList.add('hidden'); };
  document.addEventListener('click', (e) => {
    if (e.target.closest('#recents-clear')) { FRX.state.recents = []; FRX.save(); FRX.showRecents(); }
    if (e.target.closest('#recents-home')) { FRX.hideRecents(); FRX.goHome(); }
  });

  /* ================================ SHADE ================================ */
  const TILES = [
    { id: 'wifi', title: 'Wi-Fi', icon: 'wifi', get: (s) => s.wifi, set: (s, v) => { s.wifi = v; if (v) s.airplane = false; }, sub: (s) => s.wifi ? 'FRX-Office-5G' : '已關閉' },
    { id: 'bt', title: '藍牙', icon: 'bluetooth', get: (s) => s.bluetooth, set: (s, v) => { s.bluetooth = v; }, sub: (s) => s.bluetooth ? '已開啟' : '已關閉' },
    { id: 'dnd', title: '勿擾模式', icon: 'dnd', get: (s) => s.dnd, set: (s, v) => { s.dnd = v; s.silent = v; }, sub: (s) => s.dnd ? '已開啟' : '已關閉' },
    { id: 'torch', title: '手電筒', icon: 'flashlight', get: (s) => s.torch, set: (s, v) => { s.torch = v; const ov = $('torch-overlay'); if (ov) ov.classList.toggle('hidden', !v); } },
    { id: 'airplane', title: '飛航模式', icon: 'airplane', get: (s) => s.airplane, set: (s, v) => { s.airplane = v; if (v) { s.wifi = false; s.bluetooth = false; } }, sub: (s) => s.airplane ? '已開啟' : '已關閉' },
    { id: 'rotate', title: '自動旋轉', icon: 'rotate', get: (s) => s.autoRotate, set: (s, v) => { s.autoRotate = v; }, sub: (s) => s.autoRotate ? '已開啟' : '已鎖定直向' },
    { id: 'saver', title: '省電模式', icon: 'saver', get: (s) => s.batterySaver, set: (s, v) => { s.batterySaver = v; }, sub: (s) => s.batterySaver ? '已開啟' : '已關閉' },
    { id: 'hotspot', title: '熱點', icon: 'hotspot', get: (s) => s.hotspot, set: (s, v) => { s.hotspot = v; }, sub: (s) => s.hotspot ? 'FRX-Hotspot' : '已關閉' },
    { id: 'nfc', title: 'NFC', icon: 'nfc', get: (s) => s.nfc, set: (s, v) => { s.nfc = v; }, sub: (s) => s.nfc ? '已開啟' : '已關閉' },
    { id: 'location', title: '定位', icon: 'location', get: (s) => s.location, set: (s, v) => { s.location = v; }, sub: (s) => s.location ? '高精度' : '已關閉' },
    { id: 'dark', title: '深色主題', icon: 'dark', get: (s) => s.dark, set: (s, v) => { s.dark = v; } },
    { id: 'cast', title: '投放', icon: 'cast', get: () => false, set: () => {} },
    { id: 'screenrec', title: '螢幕錄影', icon: 'record', get: () => screenRec.active, set: () => toggleScreenRec(), sub: () => screenRec.active ? '錄影中 · 點擊停止' : '點擊開始錄影' }
  ];
  FRX.renderQsTiles = function () {
    const host = $('qs-tiles');
    if (!host) return;
    const s = FRX.state;
    const owner = $('shade-owner');
    if (owner) owner.textContent = `FRX OS · ${s.device.owner} · ${Math.round(FRX.battery.level)}%`;
    host.innerHTML = TILES.map((t) => {
      const on = !!t.get(s);
      return `<button class="qs-tile ${on ? 'active' : ''}" data-tile="${t.id}">
        <span class="qt-ico">${iconSvg(t.icon)}</span>
        <span class="qt-main"><span class="qt-title">${t.title}</span><span class="qt-sub">${t.sub ? t.sub(s) : on ? '已開啟' : '已關閉'}</span></span>
      </button>`;
    }).join('');
    host.querySelectorAll('[data-tile]').forEach((b) => {
      let lp = null, longFired = false;
      b.addEventListener('pointerdown', () => {
        longFired = false;
        lp = setTimeout(() => {
          longFired = true;
          const t = TILES.find((x) => x.id === b.dataset.tile);
          if (!t) return;
          const map = { wifi: 'network', bt: 'devices', dnd: 'sound', torch: 'display', airplane: 'network', rotate: 'display', saver: 'battery', hotspot: 'network', nfc: 'devices', location: 'location', dark: 'display', cast: 'devices' };
          FRX.toggleShade(false);
          FRX.openApp('settings', { section: map[t.id] || 'system' });
        }, 520);
      });
      b.addEventListener('pointerup', () => clearTimeout(lp));
      b.addEventListener('pointerleave', () => clearTimeout(lp));
      b.addEventListener('click', () => {
        if (longFired) { longFired = false; return; }
        const t = TILES.find((x) => x.id === b.dataset.tile);
        if (!t) return;
      t.set(s, !t.get(s));
      FRX.sound('tap');
      FRX.applyTheme();
      FRX.renderQsTiles(); FRX.renderStatusBar(); FRX.save();
      });
    });
  };
  FRX.toggleShade = function (open) {
    if (FRX.locked) open = false;
    FRX.shadeOpen = open;
    const shade = $('shade');
    if (!shade) return;
    shade.classList.toggle('open', open);
    if (open) { FRX.renderQsTiles(); FRX.renderNotifications(); }
  };
  FRX.closeShadeIfOpen = function () { if (FRX.shadeOpen) FRX.toggleShade(false); };

  document.addEventListener('click', (e) => {
    if (e.target.closest('#shade-settings')) { FRX.toggleShade(false); FRX.openApp('settings'); }
    if (e.target.closest('#shade-power')) { $('power-menu').classList.remove('hidden'); }
    if (e.target.closest('#notif-clear')) { FRX.state.notifications = []; FRX.save(); FRX.renderNotifications(); FRX.renderStatusBar(); }
    if (e.target.closest('#notif-test')) FRX.notify('messages', '新訊息', '這是一則測試通知');
  });
  const qsB = $('qs-brightness'), qsV = $('qs-volume');
  if (qsB) qsB.addEventListener('input', () => FRX.setBrightness(qsB.value, false));
  if (qsB) qsB.addEventListener('change', () => FRX.setBrightness(qsB.value, true));
  if (qsV) qsV.addEventListener('input', () => FRX.setVolume(qsV.value, false));
  if (qsV) qsV.addEventListener('change', () => FRX.setVolume(qsV.value, true));

  /* -------- shade open by swipe from top -------- */
  (function () {
    const sb = $('status-bar');
    if (!sb) return;
    let y0 = null;
    sb.addEventListener('pointerdown', (e) => { y0 = e.clientY; });
    sb.addEventListener('pointerup', (e) => {
      if (y0 !== null && e.clientY - y0 > 18) FRX.toggleShade(true);
      else if (y0 !== null && Math.abs(e.clientY - y0) < 8) FRX.toggleShade(!FRX.shadeOpen);
      y0 = null;
    });
    const shade = $('shade');
    let sy = null;
    shade.addEventListener('pointerdown', (e) => { if (e.target.closest('input,button')) return; sy = e.clientY; });
    shade.addEventListener('pointerup', (e) => {
      if (sy !== null && sy - e.clientY > 50) FRX.toggleShade(false);
      sy = null;
    });
  })();

  /* ============================ NOTIFICATIONS ============================ */
  FRX.renderNotifications = function () {
    const host = $('shade-notifs');
    if (host) {
      host.innerHTML = FRX.state.notifications.length ? FRX.state.notifications.map((n) => {
        const app = FRX.getApp(n.app) || { name: 'FRX', icon: 'info' };
        const actionable = n.app === 'messages' || n.app === 'mail';
        return `<div class="shade-notif" data-notif="${n.id}">
          <span class="sn-ico">${iconSvg(app.icon)}</span>
          <span class="sn-main"><span class="sn-app">${FRX.esc(app.name)}</span><span class="sn-title">${FRX.esc(n.title)}</span><span class="sn-body">${FRX.esc(n.body)}</span>
          ${actionable ? `<span class="sn-actions"><button data-reply="${n.app}">回覆</button><button data-open="${n.app}">開啟</button></span>` : ''}</span>
          <span class="sn-side"><span class="sn-time">${FRX.notifyTime(n.time)}</span><button class="sn-close" data-dismiss="${n.id}" aria-label="清除">${iconSvg('close')}</button></span>
        </div>`;
      }).join('') : `<div class="empty" style="padding:18px 0;font-size:11px">${iconSvg('dnd')}<div>沒有通知</div></div>`;
      host.querySelectorAll('[data-dismiss]').forEach((b) => b.onclick = (e) => {
        e.stopPropagation();
        FRX.state.notifications = FRX.state.notifications.filter((x) => x.id !== b.dataset.dismiss);
        FRX.save(); FRX.renderNotifications();
      });
      host.querySelectorAll('[data-reply],[data-open]').forEach((b) => b.onclick = (e) => {
        e.stopPropagation();
        const app = b.dataset.reply || b.dataset.open;
        FRX.toggleShade(false);
        FRX.openApp(app);
      });
      host.querySelectorAll('[data-notif]').forEach((el) => el.addEventListener('click', (e) => {
        if (e.target.closest('button')) return;
        const n = FRX.state.notifications.find((x) => x.id === el.dataset.notif);
        if (n) { FRX.toggleShade(false); FRX.openApp(n.app); }
      }));
    }
    FRX.renderShadeMedia();
    FRX.renderLock();
    FRX.renderStatusNotifIcons();
  };

  FRX.renderShadeMedia = function () {
    const slot = $('shade-slot-1');
    if (!slot) return;
    const st = FRX.state;
    if (!st.music.playing) { slot.innerHTML = ''; return; }
    const t = (FRX.MUSIC_TRACKS || [])[st.music.track % Math.max(1, (FRX.MUSIC_TRACKS || []).length)] || { title: 'Quantum Horizon', artist: 'FRX Sound Lab' };
    slot.innerHTML = `<div class="qs-media"><div class="qm-art">${iconSvg('music')}</div><div class="qm-info"><b>${FRX.esc(t.title)}</b><span>${FRX.esc(t.artist)}</span></div><button id="qm-toggle">${iconSvg('pause')}</button></div>`;
    const b = slot.querySelector('#qm-toggle');
    if (b) b.onclick = () => { FRX.toggleMusic(); };
  };

  /* ================================ POWER ================================ */
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-power]');
    if (b) {
      const act = b.dataset.power;
      $('power-menu').classList.add('hidden');
      if (act === 'lock') FRX.lockDevice();
      else if (act === 'restart') FRX.boot.restart();
      else if (act === 'off') FRX.boot.powerOff();
      else if (act === 'emergency') FRX.startCall('緊急電話', '112', true);
    }
    if (e.target.closest('#power-cancel')) $('power-menu').classList.add('hidden');
  });

  /* =============================== CALL UI =============================== */
  FRX.startCall = function (name, number, emergency) {
    const st = FRX.state;
    const existing = document.getElementById('call-screen');
    if (existing) existing.remove();
    const scr = FRX.el('div', { id: 'call-screen', class: 'call-screen' });
    scr.innerHTML = `
      <div class="call-top">
        <div class="call-avatar" style="background:${emergency ? 'linear-gradient(135deg,#7f1d1d,#450a0a)' : 'linear-gradient(135deg,#0e7490,#164e63)'}">${iconSvg(emergency ? 'emergency' : 'user')}</div>
        <div class="call-name">${FRX.esc(name)}</div>
        <div class="call-number">${FRX.esc(number)}</div>
        <div class="call-status" id="call-status">正在撥號…</div>
      </div>
      <div class="call-mid" id="call-mid"></div>
      <div class="call-actions">
        <button class="call-act" id="call-mute">${iconSvg('mic')}<span>靜音</span></button>
        <button class="call-act" id="call-keypad">${iconSvg('calculator')}<span>鍵盤</span></button>
        <button class="call-act" id="call-speaker">${iconSvg('volume')}<span>擴音</span></button>
        <button class="call-end" id="call-end">${iconSvg('phone-off')}</button>
      </div>`;
    $('os').appendChild(scr);
    FRX.sound('ring');
    let secs = 0, connected = false;
    setTimeout(() => {
      connected = true;
      const stEl = $('call-status');
      if (stEl) stEl.textContent = '通話中';
      FRX._callTimer = setInterval(() => {
        secs++;
        const el = $('call-status');
        if (el) el.textContent = `通話中 ${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`;
      }, 1000);
    }, 2600);
    const end = () => {
      clearInterval(FRX._callTimer);
      scr.classList.add('call-out');
      setTimeout(() => scr.remove(), 320);
      FRX.notify('phone', '通話結束', `${name} · ${Math.floor(secs / 60)} 分 ${secs % 60} 秒`);
    };
    $('call-end').onclick = end;
    $('call-mute').onclick = (e) => { e.currentTarget.classList.toggle('on'); };
    $('call-speaker').onclick = (e) => { e.currentTarget.classList.toggle('on'); };
    $('call-keypad').onclick = () => { const mid = $('call-mid'); if (mid) mid.innerHTML = '<div class="call-keypad">' + [1,2,3,4,5,6,7,8,9,'*',0,'#'].map((k) => `<button>${k}</button>`).join('') + '</div>'; };
    return { end, connected: () => connected };
  };

  /* ================================ NAV BAR ============================== */
  FRX.renderNavBar = function () {
    const nav = $('nav-bar');
    if (!nav) return;
    const mode = FRX.state.nav;
    nav.className = mode === '3button' ? 'three-btn' : 'gesture';
    if (mode === '3button') {
      nav.innerHTML = `
        <button id="nav-back" aria-label="返回">${iconSvg('back')}</button>
        <button id="nav-home" aria-label="主畫面"><span class="nav-home"></span></button>
        <button id="nav-recents" aria-label="最近應用程式">${iconSvg('recents')}</button>`;
      $('nav-back').onclick = () => FRX.back();
      $('nav-home').onclick = () => FRX.goHome();
      $('nav-recents').onclick = () => FRX.showRecents();
    } else {
      nav.innerHTML = '<div class="nav-pill"></div>';
    }
    // edge hints
    if (!document.getElementById('edge-hint-left')) {
      const l = FRX.el('div', { id: 'edge-hint-left', class: 'nav-back-hint left' }, iconSvg('chevron-right'));
      const r = FRX.el('div', { id: 'edge-hint-right', class: 'nav-back-hint right' }, iconSvg('chevron-left'));
      $('os').appendChild(l); $('os').appendChild(r);
    }
  };

  /* -------- Gestures -------- */
  (function () {
    const os = $('os');
    if (!os) return;
    let sx = 0, sy = 0, edge = null, t0 = 0, tracking = false;
    const bottomZone = () => 44;
    os.addEventListener('pointerdown', (e) => {
      if (e.target.closest('input, textarea, select')) return;
      const rect = os.getBoundingClientRect();
      const x = e.clientX - rect.left, y = e.clientY - rect.top;
      if (x < 24) edge = 'left';
      else if (x > rect.width - 24) edge = 'right';
      else if (y > rect.height - bottomZone()) edge = 'bottom';
      else edge = null;
      if (edge) { sx = e.clientX; sy = e.clientY; t0 = performance.now(); tracking = true; }
    });
    os.addEventListener('pointermove', (e) => {
      if (!tracking || !edge || edge === 'bottom') return;
      const dx = edge === 'left' ? e.clientX - sx : sx - e.clientX;
      const hint = document.getElementById(edge === 'left' ? 'edge-hint-left' : 'edge-hint-right');
      if (hint && dx > 12) hint.classList.add('show');
    });
    os.addEventListener('pointerup', (e) => {
      if (!tracking) return;
      tracking = false;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      const dt = performance.now() - t0;
      document.querySelectorAll('.nav-back-hint').forEach((h) => h.classList.remove('show'));
      if (edge === 'left' || edge === 'right') {
        const inward = edge === 'left' ? dx : -dx;
        if (inward > 54 && Math.abs(dy) < 90) FRX.back();
      } else if (edge === 'bottom') {
        if (FRX.locked) return;
        if (!FRX.activeAppId) return; // home handles its own swipe-up (app drawer)
        if (-dy > 60) {
          if (dt > 340 || -dy > 180) FRX.showRecents();
          else FRX.goHome();
        }
      }
      edge = null;
    });
    os.addEventListener('pointercancel', () => { tracking = false; edge = null; document.querySelectorAll('.nav-back-hint').forEach((h) => h.classList.remove('show')); });
  })();

  /* ============================== MUSIC / TORCH ========================== */
  FRX.toggleMusic = function () {
    FRX.state.music.playing = !FRX.state.music.playing;
    FRX.renderLock();
    FRX.toast(FRX.state.music.playing ? '正在播放音樂' : '已暫停', 'music');
    FRX.save();
  };

  /* ============================== ORIENTATION ============================ */
  FRX.checkOrientation = function () {
    const hint = $('rotate-hint');
    if (!hint) return;
    const landscape = window.innerWidth > window.innerHeight && window.innerHeight < 480;
    hint.classList.toggle('hidden', !(landscape && !FRX.state.autoRotate));
  };
  window.addEventListener('orientationchange', () => setTimeout(FRX.checkOrientation, 120));

  /* ============================== KEY SHORTCUTS ========================== */
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') FRX.back();
  });

  /* ============================== BOOT-RELATED =========================== */
  FRX.finishBootToLock = function () {
    FRX.mountOS(!FRX.state.onboarded);
  };
})();
