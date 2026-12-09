/* FRX OS · core: state, persistence, utilities, sound, dialogs */
(function () {
  const FRX = (window.FRX = window.FRX || {});
  const LS_KEY = 'FRX_OS_STATE_V3';
  const LS_BACKUP = 'FRX_OS_STATE_V3_BACKUP';
  const IDB_NAME = 'FRX_OS_MEDIA_V1';

  /* ------------------------------ utilities ------------------------------ */
  FRX.$ = (sel, root) => (root || document).querySelector(sel);
  FRX.$$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  FRX.el = function (tag, attrs, html) {
    const n = document.createElement(tag);
    if (attrs) for (const k in attrs) {
      if (k === 'class') n.className = attrs[k];
      else if (k === 'style') n.style.cssText = attrs[k];
      else if (k.startsWith('on') && typeof attrs[k] === 'function') n.addEventListener(k.slice(2), attrs[k]);
      else if (attrs[k] !== null && attrs[k] !== undefined) n.setAttribute(k, attrs[k]);
    }
    if (html !== undefined) n.innerHTML = html;
    return n;
  };
  FRX.uid = (p) => (p || 'id') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
  FRX.clone = (o) => JSON.parse(JSON.stringify(o));
  FRX.esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  FRX.pad = (n) => String(n).padStart(2, '0');
  FRX.fmtTime = (d) => { d = d || new Date(); return FRX.pad(d.getHours()) + ':' + FRX.pad(d.getMinutes()); };
  FRX.fmtDate = (d) => { d = d || new Date(); const w = ['週日', '週一', '週二', '週三', '週四', '週五', '週六']; return (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + w[d.getDay()]; };
  FRX.fmtFullDate = (d) => { d = d || new Date(); return d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日'; };
  FRX.wait = (ms) => new Promise((r) => setTimeout(r, ms));
  FRX.deepMerge = function (base, over) {
    if (Array.isArray(base)) return Array.isArray(over) ? over : base;
    if (base && typeof base === 'object') {
      const out = {};
      for (const k in base) out[k] = k in (over || {}) ? FRX.deepMerge(base[k], over[k]) : base[k];
      if (over) for (const k in over) if (!(k in base)) out[k] = over[k];
      return out;
    }
    return over === undefined ? base : over;
  };

  /* ------------------------------ wallpapers ----------------------------- */
  FRX.WALLPAPERS = [
    { id: 'quantum', name: '量子深空', css: 'radial-gradient(circle at 18% 20%, #0b4f6c 0%, transparent 46%), radial-gradient(circle at 82% 30%, #0a4d3a 0%, transparent 44%), radial-gradient(circle at 50% 92%, #141c3a 0%, #04070c 72%)' },
    { id: 'aurora', name: '極光', css: 'linear-gradient(150deg, #071a2b 0%, #0b3d5c 34%, #0d5c4a 62%, #050b12 100%)' },
    { id: 'obsidian', name: '黑曜石', css: 'radial-gradient(circle at 78% 14%, #1e3a5f 0%, transparent 40%), linear-gradient(165deg, #05080d 0%, #101a28 58%, #04060a 100%)' },
    { id: 'sunset', name: '暮光', css: 'linear-gradient(150deg, #2a1230 0%, #7a2e1e 52%, #0c0709 100%)' },
    { id: 'emerald', name: '翡翠核心', css: 'radial-gradient(circle at 24% 74%, #0f5c44 0%, transparent 50%), linear-gradient(160deg, #03150f 0%, #07121c 70%)' },
    { id: 'nebula', name: '星雲', css: 'radial-gradient(circle at 80% 18%, #3b1d63 0%, transparent 46%), linear-gradient(155deg, #0a0714 0%, #201540 58%, #05040a 100%)' },
    { id: 'steel', name: '鈦鋼', css: 'linear-gradient(140deg, #1a232c 0%, #33414d 50%, #0b1015 100%)' },
    { id: 'sand', name: '暖沙', css: 'linear-gradient(150deg, #3a2c1e 0%, #6b4c2a 48%, #14100b 100%)' }
  ];
  FRX.wallpaperCss = function (id) {
    const w = FRX.WALLPAPERS.find((x) => x.id === id) || FRX.WALLPAPERS[0];
    return w.css;
  };
  FRX.ACCENTS = ['#4fc3f7', '#3ddc84', '#ffb74d', '#f48fb1', '#b39ddb', '#ff8a65', '#81d4fa', '#aed581'];

  /* ------------------------------ app registry --------------------------- */
  FRX.apps = {};
  FRX.registerApp = function (def) { FRX.apps[def.id] = def; };
  FRX.getApp = function (id) { return FRX.apps[id] || null; };
  FRX.appList = function () { return Object.values(FRX.apps); };

  /* ------------------------------ default state -------------------------- */
  const DEFAULT_STATE = {
    version: 4,
    onboarded: false,
    device: { name: 'FRX One Ultra', owner: 'RYFN888', model: 'FRX One Ultra', build: 'FRX.20261209.300', kernel: '6.12.18-FRX-GKI', android: '16' },
    bootPace: 'realistic',
    wallpaper: 'quantum',
    accent: '#4fc3f7',
    iconShape: '28%',
    gridCols: 4,
    dark: true,
    brightness: 85,
    volume: 65,
    security: { method: 'pin', pin: '1234', pattern: [1, 2, 3, 6], password: '' },
    nav: 'gesture',
    wifi: true, bluetooth: true, airplane: false, location: true, dnd: false, autoRotate: true,
    batterySaver: false, hotspot: false, nfc: false, torch: false, flashLock: false,
    nightMode: 'auto',
    installed: ['phone', 'messages', 'browser', 'camera', 'settings', 'gallery', 'terminal', 'files', 'contacts', 'notes', 'calculator', 'clock', 'calendar', 'music', 'recorder', 'weather', 'store', 'compass', 'converter', 'frxhub', 'mail', 'maps', 'tasks', 'wallet', 'health', 'podcasts', 'tv', 'documents', 'translate', 'radio', 'sketch', 'google', 'assistant'],
    dock: ['phone', 'messages', 'browser', 'camera', 'settings'],
    homePages: [
      ['gallery', 'clock', 'calendar', 'weather', 'music', 'terminal', 'notes', 'calculator', 'files', 'store', 'frxhub', 'camera', 'google', 'assistant'],
      ['contacts', 'mail', 'maps', 'tasks', 'wallet', 'health', 'podcasts', 'tv', 'documents', 'compass', 'converter', 'recorder', 'translate', 'radio', 'sketch']
    ],
    notifications: [],
    notes: [
      { id: 'n-1', title: 'FRX OS 開發筆記', body: '1. 開機流程：終端 → 黑屏 → FRX OS → ANDROID → 載入 → 黑屏 → 鎖定畫面\n2. 系統自動存檔於 NVRAM (localStorage) 與媒體資料庫 (IndexedDB)\n3. 所有圖示皆為向量 SVG，完全離線可用', updated: Date.now() }
    ],
    contacts: [
      { id: 'c-1', name: 'FRX 核心工程師', phone: '+886 988 202 601', email: 'kernel@frx.dev', fav: true, color: '#4fc3f7' },
      { id: 'c-2', name: 'FRX 開發中心', phone: '+886 988 202 602', email: 'dev@frx.dev', fav: true, color: '#3ddc84' },
      { id: 'c-3', name: 'RYFN888', phone: '+886 988 202 600', email: 'ceo@frx.dev', fav: false, color: '#ffb74d' }
    ],
    threads: [
      {
        id: 't-1', name: 'FRX 系統通知', phone: '+886 988 202 601',
        messages: [
          { id: 'm-1', fromMe: false, text: 'FRX OS 已就緒。系統版本 16，核心 6.12.18-FRX-GKI。', time: Date.now() - 3600000 },
          { id: 'm-2', fromMe: true, text: '收到，開機流程看起來很真實。', time: Date.now() - 3000000 },
          { id: 'm-3', fromMe: false, text: '感謝。所有資料會在離開頁面時自動存檔。', time: Date.now() - 2400000 }
        ]
      },
      {
        id: 't-2', name: 'RYFN888', phone: '+886 988 202 600',
        messages: [{ id: 'm-4', fromMe: false, text: '記得測試相機的錄影與慢動作模式。', time: Date.now() - 7200000 }]
      }
    ],
    files: {
      '/': { type: 'dir' },
      '/Documents': { type: 'dir' },
      '/Downloads': { type: 'dir' },
      '/Pictures': { type: 'dir' },
      '/Music': { type: 'dir' },
      '/Documents/FRX-OS-notes.txt': { type: 'file', content: 'FRX OS 快速說明\n\n- 手勢：邊緣側滑＝返回、上滑＝主畫面、上滑停住＝最近應用\n- 快速設定：從狀態列下滑\n- 電源選單：長按電源鍵或快速設定右上角電源\n- 桌面編輯：長按桌布空白處\n', mime: 'text/plain' },
      '/Pictures/wallpaper-quantum.txt': { type: 'file', content: 'Quantum Deep Space wallpaper preset', mime: 'text/plain' }
    },
    alarms: [
      { id: 'a-1', hour: 8, minute: 0, label: '起床', enabled: true },
      { id: 'a-2', hour: 22, minute: 0, label: '休息', enabled: false }
    ],
    events: [],
    tasks: [
      { id: 'tk-1', text: '測試 FRX OS 開機流程', done: false, created: Date.now() },
      { id: 'tk-2', text: '檢查相機各模式', done: true, created: Date.now() - 86400000 }
    ],
    recordings: [],
    music: { liked: [], playing: false, track: 0 },
    browser: { history: [], bookmarks: [{ title: 'FRX 官方網站', url: 'https://frx-2026.vercel.app/' }], tabs: [] },
    emails: [
      { id: 'e-1', from: 'FRX System', subject: '歡迎使用 FRX OS 16', body: '您的裝置已成功啟動。\n\n此版本包含手勢導覽、快速設定、完整相機模式與離線應用程式。', time: Date.now() - 5400000, read: false },
      { id: 'e-2', from: 'FRX Store', subject: '本週精選應用程式', body: '查看 FRX Store 中的新應用程式與系統更新。', time: Date.now() - 86400000, read: true }
    ],
    wallet: [
      { id: 'w-1', name: 'FRX Pay', number: '•••• 8801', color: 'linear-gradient(135deg,#0e7490,#155e75)' },
      { id: 'w-2', name: 'Transit Card', number: '•••• 4120', color: 'linear-gradient(135deg,#7c2d12,#431407)' }
    ],
    health: { steps: 6420, stepsGoal: 8000, heart: 72, sleep: 7.2 },
    pods: [
      { id: 'p-1', title: 'FRX 開發日誌', show: 'FRX Engineering', minutes: 32, hue: 205 },
      { id: 'p-2', title: '行動系統的未來', show: 'Open Mobile', minutes: 48, hue: 150 },
      { id: 'p-3', title: '離線優先設計', show: 'Web Native', minutes: 26, hue: 280 }
    ],
    videos: [
      { id: 'v-1', title: 'FRX OS 開機展示', channel: 'FRX Official', views: '128K', hue: 200 },
      { id: 'v-2', title: 'Material You 設計解析', channel: 'Design Lab', views: '84K', hue: 280 },
      { id: 'v-3', title: '網頁 PWA 全螢幕技巧', channel: 'Web Native', views: '56K', hue: 150 }
    ],
    docs: [
      { id: 'd-1', title: 'FRX OS 白皮書', size: '2.4 MB', body: 'FRX OS 是以 Android 開源專案為基礎所打造的行動作業系統。\n\n本白皮書描述系統架構、隱私模型、離線能力與更新策略。\n\n版本 16 · 2026' },
      { id: 'd-2', title: '使用手冊', size: '1.1 MB', body: '手勢導覽：\n- 從螢幕左右邊緣向內滑動：返回\n- 從底部上滑：回到主畫面\n- 從底部上滑並停住：最近使用的應用程式\n\n快速設定：從頂部狀態列向下滑動。\n\n桌面編輯：長按桌面空白處。' }
    ],
    history: [],
    recents: ['settings', 'terminal', 'frxhub'],
    splitApp: null,
    photos: [],
    customWallpaper: null,
    homeWidgetVisible: false,
    devFps: false,
    terminalHistory: [],
    callLog: [],
    calcHistory: [],
    permissions: { camera: null, microphone: null, notifications: null },
    fingerprintEnabled: true,
    connectedNetwork: 'FRX-Office-5G',
    lastBootAt: null,
    bootCount: 0,
    firstRunAt: null
  };
  FRX.DEFAULT_STATE = DEFAULT_STATE;

  FRX.state = FRX.clone(DEFAULT_STATE);

  /* ------------------------------ persistence ---------------------------- */
  let saveTimer = null, savePillTimer = null;
  FRX.hasSave = function () {
    try { return !!localStorage.getItem(LS_KEY); } catch (e) { return false; }
  };
  FRX.savedSummary = function () {
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (!raw) return null;
      const s = JSON.parse(raw);
      return {
        device: (s.device && s.device.name) || 'FRX Device',
        owner: (s.device && s.device.owner) || 'RYFN888',
        at: s.lastBootAt || s.savedAt || null,
        bootCount: s.bootCount || 0
      };
    } catch (e) { return null; }
  };
  FRX.loadState = function () {
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      FRX.state = FRX.deepMerge(FRX.clone(DEFAULT_STATE), parsed);
      if ((parsed.version || 0) < 4) {
        ['translate', 'radio', 'sketch'].forEach((id) => {
          if (!FRX.state.installed.includes(id)) FRX.state.installed.push(id);
          if (FRX.state.homePages[1] && !FRX.state.homePages[1].includes(id)) FRX.state.homePages[1].push(id);
        });
      }
      FRX.state.version = DEFAULT_STATE.version;
      return true;
    } catch (e) {
      console.warn('FRX: state load failed', e);
      return false;
    }
  };
  FRX.saveNow = function (silent) {
    try {
      const snapshot = FRX.clone(FRX.state);
      snapshot.savedAt = Date.now();
      const raw = JSON.stringify(snapshot);
      const prev = localStorage.getItem(LS_KEY);
      if (prev) localStorage.setItem(LS_BACKUP, prev);
      localStorage.setItem(LS_KEY, raw);
      if (!silent) FRX.flashSavePill();
      return true;
    } catch (e) {
      console.warn('FRX: save failed (storage full?)', e);
      return false;
    }
  };
  FRX.save = function () {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => FRX.saveNow(false), 350);
  };
  FRX.flashSavePill = function () {
    const pill = document.getElementById('save-pill');
    if (!pill) return;
    pill.classList.add('show');
    clearTimeout(savePillTimer);
    savePillTimer = setTimeout(() => pill.classList.remove('show'), 1400);
  };
  FRX.resetState = function () {
    try { localStorage.removeItem(LS_KEY); localStorage.removeItem(LS_BACKUP); } catch (e) {}
    FRX.clearMedia().catch(() => {});
    FRX.state = FRX.clone(DEFAULT_STATE);
  };

  /* ------------------------------ media (IndexedDB) ---------------------- */
  function idb() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('media')) db.createObjectStore('media');
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  FRX.mediaPut = async function (key, value) {
    try { const db = await idb(); return await new Promise((res, rej) => { const tx = db.transaction('media', 'readwrite'); tx.objectStore('media').put(value, key); tx.oncomplete = () => res(true); tx.onerror = () => rej(tx.error); }); }
    catch (e) { console.warn('FRX media put failed', e); return false; }
  };
  FRX.mediaGet = async function (key) {
    try { const db = await idb(); return await new Promise((res, rej) => { const tx = db.transaction('media', 'readonly'); const g = tx.objectStore('media').get(key); g.onsuccess = () => res(g.result); g.onerror = () => rej(g.error); }); }
    catch (e) { return null; }
  };
  FRX.mediaDelete = async function (key) {
    try { const db = await idb(); return await new Promise((res) => { const tx = db.transaction('media', 'readwrite'); tx.objectStore('media').delete(key); tx.oncomplete = () => res(true); }); } catch (e) { return false; }
  };
  FRX.clearMedia = async function () { try { await new Promise((res) => { const req = indexedDB.deleteDatabase(IDB_NAME); req.onsuccess = req.onerror = req.onblocked = () => res(); }); } catch (e) {} };
  FRX.storageEstimate = async function () { try { return await navigator.storage.estimate(); } catch (e) { return null; } };

  /* ------------------------------ sound ---------------------------------- */
  const Sound = {
    ctx: null,
    get() {
      if (!this.ctx) {
        const C = window.AudioContext || window.webkitAudioContext;
        if (C) this.ctx = new C();
      }
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return this.ctx;
    },
    tone(freq, dur, type, vol, when, slideTo) {
      const ctx = this.get();
      if (!ctx) return;
      const t0 = ctx.currentTime + (when || 0);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      const amp = Math.max(0, Math.min(1, vol == null ? 0.14 : vol)) * (FRX.state.volume / 100);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, amp), t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t0); osc.stop(t0 + dur + 0.03);
    }
  };
  FRX.playTone = function (freq, dur, type, vol) { Sound.tone(freq, dur, type, vol); };
  FRX.sound = function (name) {
    if (FRX.state.silent) return;
    switch (name) {
      case 'click': Sound.tone(1400, 0.035, 'sine', 0.05); break;
      case 'tap': Sound.tone(900, 0.05, 'sine', 0.07); break;
      case 'unlock': Sound.tone(620, 0.12, 'sine', 0.09); Sound.tone(930, 0.16, 'sine', 0.08, 0.08); break;
      case 'lock': Sound.tone(520, 0.08, 'sine', 0.08); Sound.tone(330, 0.1, 'sine', 0.07, 0.06); break;
      case 'error': Sound.tone(200, 0.16, 'square', 0.06); Sound.tone(150, 0.2, 'square', 0.05, 0.13); break;
      case 'notify': Sound.tone(880, 0.09, 'sine', 0.1); Sound.tone(1318, 0.14, 'sine', 0.09, 0.09); break;
      case 'shutter': Sound.tone(2200, 0.03, 'square', 0.06); Sound.tone(800, 0.06, 'triangle', 0.05, 0.02); break;
      case 'boot': Sound.tone(261, 0.5, 'sine', 0.08); Sound.tone(392, 0.5, 'sine', 0.07, 0.1); Sound.tone(523, 0.7, 'sine', 0.07, 0.2); break;
      case 'power': Sound.tone(420, 0.25, 'sine', 0.1, 0, 120); break;
      case 'ring':
        for (let i = 0; i < 3; i++) { Sound.tone(880, 0.24, 'sine', 0.1, i * 0.5); Sound.tone(660, 0.24, 'sine', 0.09, i * 0.5 + 0.24); }
        break;
      case 'tick': Sound.tone(1200, 0.02, 'square', 0.03); break;
    }
  };
  FRX.vibrate = function (ms) {
    if (FRX.state.silent) return;
    try { if (navigator.vibrate) navigator.vibrate(ms || 8); } catch (e) {}
  };
  FRX.hapticTap = function () { FRX.vibrate(6); FRX.sound('click'); };

  /* ------------------------------ toast / dialogs ------------------------ */
  FRX.toast = function (msg, iconName) {
    const host = document.getElementById('toast-host');
    if (!host) return;
    const t = FRX.el('div', { class: 'toast' }, `${iconName ? iconSvg(iconName) : iconSvg('info')}<span>${FRX.esc(msg)}</span>`);
    host.appendChild(t);
    while (host.children.length > 3) host.firstChild.remove();
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 260); }, 2100);
  };
  FRX.dialog = function (opts) {
    return new Promise((resolve) => {
      const host = document.getElementById('dialog-host');
      const backdrop = FRX.el('div', { class: 'dialog-backdrop' });
      const actions = (opts.actions || [{ label: '確定', value: true, solid: true }]);
      const dlg = FRX.el('div', { class: 'dialog' },
        `${opts.title ? `<h3>${FRX.esc(opts.title)}</h3>` : ''}${opts.body ? `<p>${opts.body}</p>` : ''}
         <div class="dialog-actions">${actions.map((a, i) => `<button data-i="${i}" class="${a.danger ? 'danger' : ''} ${a.solid ? 'solid' : ''} ${a.ghost ? 'ghost' : ''}">${FRX.esc(a.label)}</button>`).join('')}</div>`);
      const close = (val) => { backdrop.remove(); dlg.remove(); resolve(val); };
      dlg.querySelectorAll('.dialog-actions button').forEach((b) => b.addEventListener('click', () => close(actions[+b.dataset.i].value)));
      backdrop.addEventListener('click', () => close(null));
      host.appendChild(backdrop); host.appendChild(dlg);
    });
  };
  FRX.confirm = function (title, body, okText) {
    return FRX.dialog({ title, body, actions: [{ label: '取消', value: false }, { label: okText || '確定', value: true, solid: true }] });
  };
  FRX.alert = function (title, body) {
    return FRX.dialog({ title, body, actions: [{ label: '好', value: true, solid: true }] });
  };

  FRX.requestPermission = async function (type) {
    const labels = {
      camera: ['相機', '拍攝相片和影片'],
      microphone: ['麥克風', '錄製音訊'],
      notifications: ['通知', '傳送通知']
    };
    const info = labels[type] || [type, ''];
    FRX.state.permissions = FRX.state.permissions || {};
    const current = FRX.state.permissions[type];
    if (current === true) return true;
    if (current === false) return false;
    const ok = await FRX.dialog({
      title: `允許 FRX OS 使用${info[0]}？`,
      body: `系統將允許應用程式${info[1]}。您可以隨時在設定中變更此權限。`,
      actions: [{ label: '不允許', value: false }, { label: '允許', value: true, solid: true }]
    });
    FRX.state.permissions[type] = !!ok;
    FRX.save();
    if (type === 'notifications' && ok && window.Notification && Notification.requestPermission) {
      try { await Notification.requestPermission(); } catch (e) {}
    }
    return !!ok;
  };

  /* ------------------------------ notifications -------------------------- */
  FRX.notify = function (appId, title, body) {
    const app = FRX.getApp(appId);
    const n = { id: FRX.uid('ntf'), app: appId, title, body, time: Date.now() };
    FRX.state.notifications.unshift(n);
    FRX.state.notifications = FRX.state.notifications.slice(0, 30);
    FRX.save();
    FRX.renderNotifications();
    FRX.showHeadsUp(n);
    FRX.sound('notify');
    if (window.Notification && Notification.permission === 'granted' && document.hidden) {
      try { new Notification(title, { body, icon: app && app.touchIcon }); } catch (e) {}
    }
    return n;
  };
  FRX.showHeadsUp = function (n) {
    const hu = document.getElementById('heads-up');
    if (!hu) return;
    const app = FRX.getApp(n.app) || { name: 'FRX', icon: 'info', color: '#4fc3f7' };
    hu.innerHTML = `<div class="hu-ico">${iconSvg(app.icon)}</div><div class="hu-main"><div class="hu-app">${FRX.esc(app.name)}</div><div class="hu-title">${FRX.esc(n.title)}</div><div class="hu-body">${FRX.esc(n.body)}</div></div>`;
    hu.classList.add('show');
    clearTimeout(FRX._huTimer);
    FRX._huTimer = setTimeout(() => hu.classList.remove('show'), 3600);
    hu.onclick = () => { hu.classList.remove('show'); if (FRX.shadeOpen) FRX.toggleShade(false); FRX.openApp(n.app); };
  };
  FRX.notifyTime = function (ts) {
    const diff = Math.max(0, (Date.now() - ts) / 1000);
    if (diff < 60) return '剛剛';
    if (diff < 3600) return Math.floor(diff / 60) + ' 分鐘前';
    if (diff < 86400) return Math.floor(diff / 3600) + ' 小時前';
    return Math.floor(diff / 86400) + ' 天前';
  };

  /* ------------------------------ ripple --------------------------------- */
  FRX.attachRipples = function (root) {
    (root || document).addEventListener('pointerdown', (e) => {
      const target = e.target.closest('.ripple, .row, .qs-tile, .btn, .icon-btn, .app-node .icon-wrap, .drawer-cat, .chip, .pin-key, .tab, .power-action, .lock-quick, .lock-round, .hep-shapes button, .boot-entry, .rec-btn');
      if (!target) return;
      const rect = target.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height);
      const ink = document.createElement('span');
      ink.className = 'ripple-ink';
      ink.style.width = ink.style.height = size + 'px';
      ink.style.left = (e.clientX - rect.left - size / 2) + 'px';
      ink.style.top = (e.clientY - rect.top - size / 2) + 'px';
      if (getComputedStyle(target).position === 'static') target.style.position = 'relative';
      target.style.overflow = 'hidden';
      target.appendChild(ink);
      setTimeout(() => ink.remove(), 520);
    });
  };

  /* ------------------------------ battery / net -------------------------- */
  FRX.battery = { level: 96, charging: false };
  FRX.initBattery = function () {
    if (navigator.getBattery) {
      navigator.getBattery().then((b) => {
        const sync = () => { FRX.battery.level = Math.round(b.level * 100); FRX.battery.charging = b.charging; FRX.renderStatusBar(); };
        sync(); b.addEventListener('levelchange', sync); b.addEventListener('chargingchange', sync);
      }).catch(() => {});
    }
    setInterval(() => {
      if (!navigator.getBattery) {
        FRX.battery.level = Math.max(20, FRX.battery.level - (Math.random() < 0.06 ? 1 : 0));
        if (FRX.battery.level <= 20) FRX.battery.level = 96;
        FRX.renderStatusBar();
      }
    }, 60000);
  };
  FRX.initNetwork = function () {
    const sync = () => { FRX.online = navigator.onLine; FRX.renderStatusBar(); };
    window.addEventListener('online', sync); window.addEventListener('offline', sync); sync();
  };

  /* ------------------------------ brightness ----------------------------- */
  FRX.applyBrightness = function () {
    const dim = document.getElementById('dimmer');
    if (!dim) return;
    const b = FRX.state.brightness;
    dim.style.opacity = String(Math.max(0, (100 - b) / 100 * 0.82));
    const s1 = document.getElementById('qs-brightness'), s2 = document.getElementById('qs-brightness-val');
    if (s1) s1.value = b;
    if (s2) s2.textContent = b + '%';
  };
  FRX.setBrightness = function (v, save) {
    FRX.state.brightness = Math.max(15, Math.min(100, +v));
    FRX.applyBrightness();
    if (save) FRX.save();
  };
  FRX.applyVolume = function () {
    const s1 = document.getElementById('qs-volume'), s2 = document.getElementById('qs-volume-val');
    if (s1) s1.value = FRX.state.volume;
    if (s2) s2.textContent = FRX.state.volume + '%';
    const fill = document.getElementById('volume-fill'), label = document.getElementById('volume-val');
    if (fill) fill.style.width = FRX.state.volume + '%';
    if (label) label.textContent = FRX.state.volume + '%';
  };
  FRX.setVolume = function (v, save) {
    FRX.state.volume = Math.max(0, Math.min(100, +v));
    FRX.applyVolume();
    if (save) FRX.save();
  };
  FRX.showVolume = function () {
    const ov = document.getElementById('volume-overlay');
    if (!ov) return;
    ov.classList.remove('hidden');
    FRX.applyVolume();
    clearTimeout(FRX._volTimer);
    FRX._volTimer = setTimeout(() => ov.classList.add('hidden'), 1600);
  };

  /* ------------------------------ theme ---------------------------------- */
  FRX.applyTheme = function () {
    const s = FRX.state;
    const screen = document.getElementById('screen');
    if (!screen) return;
    screen.style.setProperty('--accent', s.accent);
    screen.style.setProperty('--icon-radius', s.iconShape);
    screen.style.setProperty('--anim', '1');
    document.documentElement.style.colorScheme = s.dark ? 'dark' : 'light';
    document.body.classList.toggle('light', !s.dark);
    const wp = document.getElementById('wallpaper');
    if (wp) {
      if (s.customWallpaper) {
        wp.style.backgroundImage = `url("${s.customWallpaper}")`;
        wp.style.backgroundSize = 'cover';
        wp.style.backgroundPosition = 'center';
      } else {
        wp.style.backgroundImage = '';
        wp.style.background = FRX.wallpaperCss(s.wallpaper);
      }
    }
    FRX.applyBrightness();
    FRX.applyVolume();
  };

  /* ------------------------------ clock ticker --------------------------- */
  FRX.initClock = function () {
    const tick = () => {
      const now = new Date();
      const hm = FRX.fmtTime(now);
      ['sb-time', 'lock-clock', 'shade-date'].forEach((id) => {
        const el = document.getElementById(id);
        if (el && id !== 'shade-date') el.textContent = hm;
      });
      const ld = document.getElementById('lock-date');
      if (ld) ld.textContent = FRX.fmtDate(now);
      const sd = document.getElementById('shade-date');
      if (sd) sd.textContent = FRX.fmtDate(now);
      const ag = document.getElementById('at-a-glance');
      if (ag) ag.innerHTML = `${iconSvg('sun')}<b>${22 + (now.getHours() % 3)}°C</b><span>晴時多雲 · 竹北</span>`;
      const lw = document.getElementById('lock-weather');
      if (lw) lw.innerHTML = `${iconSvg('sun')}<span>${22 + (now.getHours() % 3)}°C · 晴時多雲</span>`;
      FRX.checkAlarms(now);
    };
    tick();
    setInterval(tick, 1000 * 20);
    setInterval(() => {
      const el = document.getElementById('sb-time');
      if (el) el.textContent = FRX.fmtTime();
      const lc = document.getElementById('lock-clock');
      if (lc) lc.textContent = FRX.fmtTime();
    }, 10000);
  };

  /* ------------------------------ alarms --------------------------------- */
  FRX.checkAlarms = function (now) {
    const hm = now.getHours() * 60 + now.getMinutes();
    (FRX.state.alarms || []).forEach((a) => {
      if (a.enabled && a.hour * 60 + a.minute === hm && !a.firedToday) {
        a.firedToday = new Date().toDateString();
        FRX.notify('clock', '鬧鐘', a.label + '（' + FRX.pad(a.hour) + ':' + FRX.pad(a.minute) + '）');
        FRX.sound('ring');
      }
      if (a.firedToday !== new Date().toDateString()) a.firedToday = undefined;
    });
  };

  /* ------------------------------ fullscreen ----------------------------- */
  FRX.goFullscreen = async function () {
    try {
      if (!document.fullscreenElement) await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
      else await document.exitFullscreen();
    } catch (e) {}
  };

  /* ------------------------------ boot helpers --------------------------- */
  FRX.markBoot = function () {
    FRX.state.bootCount = (FRX.state.bootCount || 0) + 1;
    FRX.state.lastBootAt = Date.now();
    if (!FRX.state.firstRunAt) FRX.state.firstRunAt = Date.now();
    FRX.saveNow(true);
  };

  /* ------------------------------ keyboard ------------------------------- */
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (FRX.dialogOpen) return;
      if (FRX.shadeOpen) { FRX.toggleShade(false); return; }
      const app = document.getElementById('app-window');
      if (app && !app.classList.contains('hidden')) FRX.closeApp();
    }
  });

  /* ------------------------------ autosave ------------------------------- */
  window.addEventListener('pagehide', () => FRX.saveNow(true));
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') FRX.saveNow(true); });

  /* ------------------------------ PWA ------------------------------------ */
  FRX.initPWA = function () {
    if ('serviceWorker' in navigator && (location.protocol === 'http:' || location.protocol === 'https:')) {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone;
    FRX.standalone = !!isStandalone;
  };

  FRX.init = function () {
    FRX.attachRipples(document);
    FRX.initBattery();
    FRX.initNetwork();
    FRX.initClock();
    FRX.initPWA();
    window.addEventListener('resize', () => { FRX.checkOrientation && FRX.checkOrientation(); });
  };
})();
