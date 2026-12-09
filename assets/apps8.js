/* FRX OS · apps part 8: Google Search hub, FRX AI assistant */
(function () {
  const FRX = window.FRX;
  const U = FRX.ui;

  /* ================================= GOOGLE ============================== */
  function googleG(size) {
    const s = size || 24;
    return `<svg viewBox="0 0 48 48" width="${s}" height="${s}" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.3 17.7 9.5 24 9.5Z"/>
      <path fill="#4285F4" d="M46.1 24.6c0-1.6-.1-3.1-.4-4.6H24v9h12.4c-.5 2.9-2.1 5.4-4.5 7l7.7 6c4.5-4.2 6.5-10.3 6.5-17.4Z"/>
      <path fill="#FBBC05" d="M10.5 28.7a14.6 14.6 0 0 1 0-9.4l-7.9-6.1a24 24 0 0 0 0 21.6l7.9-6.1Z"/>
      <path fill="#34A853" d="M24 48c6.3 0 11.6-2.1 15.5-5.7l-7.7-6c-2.1 1.4-4.8 2.3-7.8 2.3-6.3 0-11.6-3.8-13.5-9.1l-7.9 6.1C6.5 42.6 14.6 48 24 48Z"/>
    </svg>`;
  }
  const G_APPS = [
    ['Gmail', 'mail', 'mail'], ['地圖', 'maps', 'maps'], ['YouTube', 'tv', 'tv'], ['相片', 'gallery', 'gallery'],
    ['雲端硬碟', 'files', 'files'], ['日曆', 'calendar', 'calendar'], ['翻譯', 'translate', 'translate'], ['Chrome', 'browser', 'browser'],
    ['Play 商店', 'store', 'store'], ['Keep', 'notes', 'notes'], ['Podcasts', 'podcasts', 'podcasts'], ['錢包', 'wallet', 'wallet'],
    ['Fit', 'health', 'health'], ['Gemini', 'sparkle', 'assistant']
  ];

  FRX.registerApp({
    id: 'google', name: 'Google', icon: 'search', bg: 'linear-gradient(135deg,#ffffff,#e8edf2)',
    category: '通訊', categoryLabel: '搜尋', developer: 'Google', coreApp: true, keywords: 'google 搜尋 search 瀏覽器',
    component(root) {
      const st = FRX.state;
      let lastResults = null;
      const { body } = U.shell(root, { title: 'Google', back: false, actions: [{ id: 'lens', icon: 'camera', label: '智慧鏡頭', onClick: () => FRX.openApp('camera') }] });
      function render() {
        body.innerHTML = `
          <div class="g-brand"><span class="g-word">${['G', 'o', 'o', 'g', 'l', 'e'].map((c, i) => `<span style="color:${['#4285F4', '#EA4335', '#FBBC05', '#4285F4', '#34A853', '#EA4335'][i]}">${c}</span>`).join('')}</span><span class="g-account">RYFN888</span></div>
          <div class="g-searchbar">${iconSvg('search')}<input id="g-input" placeholder="搜尋或輸入網址" autocomplete="off" /><button id="g-mic">${iconSvg('mic')}</button></div>
          <div class="g-chips"><span class="chip active">${navigator.onLine ? '線上' : '離線'}</span><span class="chip">AI 模式</span><span class="chip">圖片</span><span class="chip">新聞</span></div>
          <div id="g-results"></div>
          <div class="g-apps-title">Google 應用程式</div>
          <div class="g-app-grid">${G_APPS.map(([n, ic, id]) => `<button class="g-app" data-open="${id}"><span class="g-app-ico">${iconSvg(ic)}</span><span>${n}</span></button>`).join('')}</div>
          <div class="g-footer">frx-2026.vercel.app · 隱私權 · 條款 · 離線可用</div>`;
        const input = body.querySelector('#g-input');
        input.addEventListener('keydown', (e) => { if (e.key === 'Enter') doSearch(input.value); });
        body.querySelector('#g-mic').onclick = voice;
        body.querySelectorAll('[data-open]').forEach((b) => b.onclick = () => FRX.openApp(b.dataset.open));
        if (lastResults !== null) renderResults(lastResults);
      }
      function doSearch(q) {
        q = (q || '').trim();
        if (!q) return;
        if (navigator.onLine) {
          FRX.openApp('browser', { url: 'https://www.google.com/search?q=' + encodeURIComponent(q) });
          return;
        }
        const ql = q.toLowerCase();
        const results = [];
        FRX.appList().forEach((a) => { if ((a.name + ' ' + a.id + ' ' + (a.keywords || '')).toLowerCase().includes(ql)) results.push({ icon: a.icon, title: a.name, sub: '應用程式 · ' + a.category, open: () => FRX.openApp(a.id) }); });
        FRX.state.notes.forEach((n) => { if ((n.title + n.body).toLowerCase().includes(ql)) results.push({ icon: 'notes', title: n.title, sub: '記事本 · ' + n.body.slice(0, 40), open: () => FRX.openApp('notes') }); });
        FRX.state.contacts.forEach((c) => { if ((c.name + c.phone).toLowerCase().includes(ql)) results.push({ icon: 'contacts', title: c.name, sub: '聯絡人 · ' + c.phone, open: () => FRX.openApp('contacts') }); });
        Object.keys(FRX.state.files).forEach((p) => { const f = FRX.state.files[p]; if (f.type === 'file' && (p + (f.content || '')).toLowerCase().includes(ql)) results.push({ icon: 'file', title: p.split('/').pop(), sub: '檔案 · ' + p, open: () => FRX.openApp('files') }); });
        FRX.state.tasks.forEach((t) => { if (t.text.toLowerCase().includes(ql)) results.push({ icon: 'tasks', title: t.text, sub: '待辦事項', open: () => FRX.openApp('tasks') }); });
        lastResults = { q, results };
        renderResults(lastResults);
      }
      function renderResults(data) {
        const host = body.querySelector('#g-results');
        if (!host) return;
        host.innerHTML = `<div class="g-offline-note">${iconSvg('wifi')} 離線模式 · 顯示本機搜尋結果</div>
          <div class="g-res-query">「${FRX.esc(data.q)}」</div>
          ${data.results.length ? `<div class="list">${data.results.map((r, i) => `<div class="row" data-r="${i}"><span class="row-ico" style="background:rgba(255,255,255,.07);color:#4fc3f7">${iconSvg(r.icon)}</span><span class="row-main"><span class="row-title">${FRX.esc(r.title)}</span><span class="row-sub">${FRX.esc(r.sub)}</span></span><span class="row-end">${iconSvg('chevron-right')}</span></div>`).join('')}</div>` : U.empty('找不到本機結果', 'search')}
          <button class="btn ghost" id="g-online" style="margin-top:8px">${iconSvg('browser')} 線上搜尋（需要網路）</button>`;
        host.querySelectorAll('[data-r]').forEach((r) => r.onclick = () => { const item = data.results[+r.dataset.r]; if (item) item.open(); });
        const on = host.querySelector('#g-online');
        if (on) on.onclick = () => { if (navigator.onLine) FRX.openApp('browser', { url: 'https://www.google.com/search?q=' + encodeURIComponent(data.q) }); else FRX.toast('目前沒有網路連線', 'wifi'); };
      }
      function voice() {
        const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SR) { FRX.toast('此瀏覽器不支援語音搜尋', 'mic'); return; }
        try {
          const rec = new SR(); rec.lang = 'zh-TW'; rec.interimResults = false;
          rec.onresult = (e) => { const t = e.results[0][0].transcript; const i = body.querySelector('#g-input'); if (i) i.value = t; doSearch(t); };
          rec.onerror = () => FRX.toast('語音辨識失敗', 'mic');
          rec.start();
          FRX.toast('請開始說話…', 'mic');
        } catch (e) { FRX.toast('無法啟動語音搜尋', 'mic'); }
      }
      render();
    }
  });

  /* ================================== FILES =============================== */
  FRX.registerApp({
    id: 'files', name: '檔案', icon: 'files', bg: 'linear-gradient(135deg,#ec4899,#9d174d)',
    category: '系統', categoryLabel: '系統', developer: 'FRX OS', coreApp: true,
    component(root) {
      const st = FRX.state;
      let cwd = '/';
      function entries() {
        const prefix = cwd === '/' ? '/' : cwd + '/';
        const map = new Map();
        Object.keys(st.files).forEach((p) => {
          if (!p.startsWith(prefix)) return;
          const rest = p.slice(prefix.length);
          if (!rest) return;
          const seg = rest.split('/')[0];
          const full = prefix + seg;
          const isDir = rest.includes('/') || (st.files[full] && st.files[full].type === 'dir');
          if (!map.has(seg)) map.set(seg, { name: seg, path: full, type: isDir ? 'dir' : 'file' });
        });
        return [...map.values()].sort((a, b) => (a.type === b.type ? a.name.localeCompare(b.name, 'zh-Hant') : a.type === 'dir' ? -1 : 1));
      }
      function render() {
        root.innerHTML = '';
        const { body } = U.shell(root, {
          title: '檔案', back: false,
          actions: [{ id: 'newdir', icon: 'folder', label: '新增資料夾', onClick: () => create('dir') }, { id: 'newfile', icon: 'plus', label: '新增檔案', onClick: () => create('file') }]
        });
        const parts = cwd.split('/').filter(Boolean);
        const crumbs = [{ name: '內部儲存空間', path: '/' }].concat(parts.map((p, i) => ({ name: p, path: '/' + parts.slice(0, i + 1).join('/') })));
        const list = entries();
        const fileCount = Object.keys(st.files).filter((p) => st.files[p].type === 'file').length;
        body.innerHTML = `
          <div class="files-crumbs">${crumbs.map((c, i) => `${i ? iconSvg('chevron-right') : ''}<button data-crumb="${FRX.esc(c.path)}" class="${i === crumbs.length - 1 ? 'active' : ''}">${FRX.esc(c.name)}</button>`).join('')}</div>
          <div class="files-stats">${iconSvg('download')} ${fileCount} 個檔案 · ${(Object.keys(st.files).length)} 個項目 · 本機儲存空間</div>
          <div class="files-grid">${list.length ? list.map((it) => `<button class="file-cell" data-open="${FRX.esc(it.path)}" data-type="${it.type}">
            <span class="file-ico ${it.type}">${iconSvg(it.type === 'dir' ? 'folder' : fileIcon(it.name))}</span>
            <span class="file-name">${FRX.esc(it.name)}</span>
            <span class="file-sub">${it.type === 'dir' ? '資料夾' : fileSize(it.path)}</span>
            <span class="file-del" data-del="${FRX.esc(it.path)}">${iconSvg('trash')}</span>
          </button>`).join('') : U.empty('這個資料夾是空的', 'folder')}</div>`;
        body.querySelectorAll('[data-crumb]').forEach((b) => b.onclick = () => { cwd = b.dataset.crumb; render(); });
        body.querySelectorAll('[data-open]').forEach((b) => b.onclick = (e) => {
          if (e.target.closest('[data-del]')) return;
          const p = b.dataset.open;
          if (b.dataset.type === 'dir') { cwd = p; render(); }
          else viewer(p);
        });
        body.querySelectorAll('[data-del]').forEach((b) => b.onclick = async (e) => {
          e.stopPropagation();
          const p = b.dataset.del;
          if (await FRX.confirm('刪除？', FRX.esc(p) + ' 將被永久刪除。', '刪除')) {
            delete st.files[p];
            Object.keys(st.files).forEach((k) => { if (k.startsWith(p + '/')) delete st.files[k]; });
            FRX.save(); render();
          }
        });
      }
      function fileIcon(name) {
        if (/\.(png|jpe?g|gif|webp|svg)$/i.test(name)) return 'image';
        if (/\.(mp3|wav|ogg|m4a)$/i.test(name)) return 'music';
        if (/\.(mp4|webm|mov)$/i.test(name)) return 'video';
        return 'file';
      }
      function fileSize(path) {
        const f = st.files[path];
        const bytes = new Blob([(f && f.content) || '']).size;
        return bytes < 1024 ? bytes + ' B' : (bytes / 1024).toFixed(1) + ' KB';
      }
      function viewer(path) {
        const f = st.files[path];
        root.innerHTML = '';
        FRX._appBack = () => { render(); return true; };
        const { body } = U.shell(root, {
          title: path.split('/').pop(), sub: path, onBack: () => render(),
          actions: [{ id: 'del', icon: 'trash', onClick: async () => { if (await FRX.confirm('刪除檔案？', '', '刪除')) { delete st.files[path]; FRX.save(); render(); } } }]
        });
        body.innerHTML = `<div class="file-viewer">${f && f.content ? FRX.esc(f.content).replace(/\n/g, '<br>') : '<span class="muted">（空檔案）</span>'}</div>`;
      }
      async function create(type) {
        const v = await U.formDialog({
          title: type === 'dir' ? '新增資料夾' : '新增檔案',
          fields: [{ name: 'name', label: '名稱', value: type === 'dir' ? '新資料夾' : '新檔案.txt' }].concat(type === 'file' ? [{ name: 'content', label: '內容', type: 'textarea' }] : [])
        });
        if (!v || !v.name.trim()) return;
        const base = cwd === '/' ? '' : cwd;
        const path = base + '/' + v.name.trim();
        st.files[path] = type === 'dir' ? { type: 'dir' } : { type: 'file', content: v.content || '', mime: 'text/plain' };
        FRX.save(); render();
      }
      render();
    }
  });

  /* ================================ ASSISTANT ============================ */  function sparkleSvg() {
    return `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.2c.5 4.7 2.9 7.1 7.6 7.6-4.7.5-7.1 2.9-7.6 7.6-.5-4.7-2.9-7.1-7.6-7.6 4.7-.5 7.1-2.9 7.6-7.6Z"/><path d="M19 14.6c.25 2.3 1.45 3.5 3.75 3.75-2.3.25-3.5 1.45-3.75 3.75-.25-2.3-1.45-3.5-3.75-3.75 2.3-.25 3.5-1.45 3.75-3.75Z" opacity=".75"/></svg>`;
  }
  FRX.registerApp({
    id: 'assistant', name: 'FRX 助理', icon: 'sparkle', bg: 'linear-gradient(135deg,#4285f4,#174ea6)',
    category: '系統', categoryLabel: 'AI', developer: 'FRX OS', keywords: 'gemini ai 助理 assistant 語音',
    component(root) {
      const st = FRX.state;
      if (!st.aiMessages) st.aiMessages = [{ role: 'ai', text: '您好，我是 FRX 助理。我可以幫您開啟應用程式、查詢時間、電池與設定鬧鐘。這台裝置完全離線運作。' }];
      root.innerHTML = `
        <header class="app-header"><button class="icon-btn" data-back>${iconSvg('back')}</button><div class="ah-main"><h2>FRX 助理</h2><div class="sub">離線 · 裝置端處理</div></div><button class="icon-btn" id="ai-clear">${iconSvg('trash')}</button></header>
        <div class="ai-chat">
          <div class="ai-msgs" id="ai-msgs"></div>
          <div class="ai-suggest" id="ai-suggest">${['你可以做什麼？', '現在幾點？', '打開相機', '電池電量', '設定鬧鐘'].map((s) => `<button>${s}</button>`).join('')}</div>
          <div class="ai-inputbar"><input id="ai-input" placeholder="詢問 FRX 助理…" /><button id="ai-send">${iconSvg('send')}</button></div>
        </div>`;
      const msgs = root.querySelector('#ai-msgs');
      const input = root.querySelector('#ai-input');
      root.querySelector('[data-back]').onclick = () => FRX.closeApp();
      root.querySelector('#ai-clear').onclick = () => { st.aiMessages = []; FRX.save(); renderMsgs(); };
      function renderMsgs() {
        msgs.innerHTML = st.aiMessages.map((m) => `<div class="ai-msg ${m.role}">${m.role === 'ai' ? `<span class="ai-avatar">${sparkleSvg()}</span>` : ''}<div class="ai-bubble">${FRX.esc(m.text).replace(/\n/g, '<br>')}</div></div>`).join('');
        msgs.scrollTop = msgs.scrollHeight;
      }
      async function respond(text) {
        const t = text.toLowerCase();
        let reply = '';
        let action = null;
        const app = FRX.appList().find((a) => t.includes(a.name.toLowerCase()));
        if (app && /打開|開啟|open/.test(t)) { reply = `好的，正在為您開啟「${app.name}」。`; action = () => FRX.openApp(app.id); }
        else if (/幾點|時間|time/.test(t)) reply = `現在時間是 ${new Date().toLocaleString('zh-TW', { hour12: false })}。`;
        else if (/電池|電量|battery/.test(t)) reply = `目前電池電量約 ${Math.round(FRX.battery.level)}%${FRX.battery.charging ? '，正在充電中' : ''}。`;
        else if (/鬧鐘|alarm/.test(t)) { reply = '已為您開啟時鐘的鬧鐘頁面。'; action = () => FRX.openApp('clock', { tab: 'alarms' }); }
        else if (/設定|settings/.test(t)) { reply = '正在開啟系統設定。'; action = () => FRX.openApp('settings'); }
        else if (/你是誰|功能|做什麼|help|可以/.test(t)) reply = '我可以：\n• 幫你開啟已安裝的應用程式\n• 查詢時間與電池狀態\n• 開啟鬧鐘、設定與地圖\n• 回答這台裝置的基本問題\n\n所有處理都在裝置端完成，不需要網路。';
        else if (/你好|hi|hello/.test(t)) reply = '你好！有什麼我可以幫忙的嗎？';
        else if (/拍照|相機|camera/.test(t)) { reply = '正在開啟相機。'; action = () => FRX.openApp('camera'); }
        else reply = `我理解您想問「${text}」。這是離線助理，我可以幫您開啟應用程式、查詢時間與電池，或引導您到設定。您也可以試試「打開地圖」或「現在幾點」。`;
        st.aiMessages.push({ role: 'ai', text: reply });
        FRX.save();
        renderMsgs();
        if (action) setTimeout(action, 700);
      }
      function send(text) {
        text = (text || '').trim();
        if (!text) return;
        st.aiMessages.push({ role: 'user', text });
        input.value = '';
        renderMsgs();
        const typing = FRX.el('div', { class: 'ai-msg ai' }, `<span class="ai-avatar">${sparkleSvg()}</span><div class="ai-bubble ai-typing"><i></i><i></i><i></i></div>`);
        msgs.appendChild(typing);
        msgs.scrollTop = msgs.scrollHeight;
        setTimeout(() => { typing.remove(); respond(text); FRX.sound('notify'); }, 650);
      }
      root.querySelector('#ai-send').onclick = () => send(input.value);
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') send(input.value); });
      root.querySelectorAll('#ai-suggest button').forEach((b) => b.onclick = () => send(b.textContent));
      renderMsgs();
    }
  });
})();
