/* FRX OS · apps part 1: UI helpers, Phone, Messages, Browser */
(function () {
  const FRX = window.FRX;

  /* =============================== UI HELPERS ============================ */
  const U = (FRX.ui = FRX.ui || {});
  U.shell = function (root, opts) {
    opts = opts || {};
    const actions = opts.actions || [];
    root.innerHTML = `
      <header class="app-header">
        ${opts.back === false ? '' : `<button class="icon-btn" data-back aria-label="返回">${iconSvg(opts.backIcon || 'back')}</button>`}
        <div class="ah-main"><h2>${FRX.esc(opts.title || '')}</h2>${opts.sub ? `<div class="sub">${FRX.esc(opts.sub)}</div>` : ''}</div>
        ${actions.map((a) => `<button class="icon-btn" data-action="${a.id}" aria-label="${FRX.esc(a.label || '')}">${iconSvg(a.icon)}</button>`).join('')}
      </header>
      <div class="app-body ${opts.bodyClass || ''}"></div>`;
    const back = root.querySelector('[data-back]');
    if (back) back.onclick = () => { if (opts.onBack) opts.onBack(); else FRX.closeApp(); };
    actions.forEach((a) => { const b = root.querySelector(`[data-action="${a.id}"]`); if (b) b.onclick = a.onClick; });
    return { header: root.querySelector('.app-header'), body: root.querySelector('.app-body') };
  };
  U.empty = function (text, iconName) {
    return `<div class="empty">${iconSvg(iconName || 'info')}<div>${FRX.esc(text)}</div></div>`;
  };
  U.avatar = function (name, color, size) {
    const ch = (name || '?').trim().charAt(0).toUpperCase();
    return `<span class="avatar" style="background:${color || '#334155'};width:${size || 40}px;height:${size || 40}px;font-size:${(size || 40) * 0.42}px">${FRX.esc(ch)}</span>`;
  };
  U.rel = FRX.notifyTime;
  U.tabs = function (host, items, active, onChange) {
    host.innerHTML = items.map((t) => `<button class="tab ${t.id === active ? 'active' : ''}" data-tab="${t.id}">${t.label}</button>`).join('');
    host.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => onChange(b.dataset.tab)));
  };
  U.switchEl = function (on, onChange) {
    const b = FRX.el('button', { class: 'switch' + (on ? ' on' : ''), role: 'switch' });
    b.onclick = () => { b.classList.toggle('on'); onChange && onChange(b.classList.contains('on')); };
    return b;
  };
  U.formDialog = async function (opts) {
    const host = document.getElementById('dialog-host');
    const backdrop = FRX.el('div', { class: 'dialog-backdrop' });
    const dlg = FRX.el('div', { class: 'dialog' });
    dlg.innerHTML = `<h3>${FRX.esc(opts.title)}</h3>
      ${(opts.fields || []).map((f) => `<label class="field"><span>${FRX.esc(f.label)}</span>${f.type === 'textarea' ? `<textarea data-f="${f.name}" rows="3">${FRX.esc(f.value || '')}</textarea>` : `<input data-f="${f.name}" type="${f.type || 'text'}" value="${FRX.esc(f.value || '')}" placeholder="${FRX.esc(f.placeholder || '')}" ${f.inputmode ? `inputmode="${f.inputmode}"` : ''} />`}</label>`).join('')}
      <div class="dialog-actions"><button class="ghost" data-x="cancel">取消</button><button class="solid" data-x="ok">${FRX.esc(opts.okText || '儲存')}</button></div>`;
    const close = (v) => { backdrop.remove(); dlg.remove(); resolve(v); };
    let resolve;
    const p = new Promise((r) => { resolve = r; });
    dlg.querySelector('[data-x="cancel"]').onclick = () => close(null);
    dlg.querySelector('[data-x="ok"]').onclick = () => {
      const out = {};
      dlg.querySelectorAll('[data-f]').forEach((i) => { out[i.dataset.f] = i.value; });
      close(out);
    };
    host.appendChild(backdrop); host.appendChild(dlg);
    return p;
  };

  /* ================================= PHONE =============================== */
  FRX.registerApp({
    id: 'phone', name: '電話', icon: 'phone', bg: 'linear-gradient(135deg,#34d399,#047857)',
    category: '通訊', categoryLabel: '通訊', developer: 'FRX OS', coreApp: true,
    shortcuts: [{ label: '撥打 FRX 開發中心', icon: 'phone', action: () => FRX.startCall('FRX 開發中心', '+886 988 202 602') }],
    component(root) {
      let tab = 'keypad', dial = '';
      const state = FRX.state;
      if (!state.callLog) state.callLog = [];
      const { body } = U.shell(root, { title: '電話', back: false, actions: [{ id: 'new', icon: 'contacts', label: '聯絡人', onClick: () => setTab('contacts') }] });
      body.classList.add('pad-0');
      body.innerHTML = `<div class="tabs" id="phone-tabs"></div><div id="phone-body" class="phone-body"></div>`;
      const tabs = body.querySelector('#phone-tabs');
      const view = body.querySelector('#phone-body');

      function setTab(t) { tab = t; U.tabs(tabs, [{ id: 'keypad', label: '撥號' }, { id: 'recents', label: '通話紀錄' }, { id: 'contacts', label: '聯絡人' }], tab, setTab); render(); }
      function render() {
        if (tab === 'keypad') {
          view.innerHTML = `
            <div class="dial-display"><div class="dial-number">${FRX.esc(dial) || '<span class="dial-hint">輸入號碼</span>'}</div><div class="dial-sub">FRX 5G · 語音與視訊通話</div></div>
            <div class="dial-keypad">${[['1', ''], ['2', 'ABC'], ['3', 'DEF'], ['4', 'GHI'], ['5', 'JKL'], ['6', 'MNO'], ['7', 'PQRS'], ['8', 'TUV'], ['9', 'WXYZ'], ['*', ''], ['0', '+'], ['#', '']].map(([k, l]) => `<button class="dial-key" data-k="${k}">${k}<small>${l}</small></button>`).join('')}</div>
            <div class="dial-actions">
              <button class="dial-call" id="dial-call">${iconSvg('phone')}</button>
              <button class="dial-del ${dial ? '' : 'invisible'}" id="dial-del">${iconSvg('back')}</button>
            </div>`;
          view.querySelectorAll('[data-k]').forEach((b) => b.onclick = () => { dial += b.dataset.k; FRX.sound('tap'); render(); });
          view.querySelector('#dial-del').onclick = () => { dial = dial.slice(0, -1); FRX.sound('tap'); render(); };
          view.querySelector('#dial-call').onclick = () => call(dial || '+886 988 202 601');
        } else if (tab === 'recents') {
          const logs = state.callLog;
          view.innerHTML = logs.length ? `<div class="list">${logs.map((l, i) => `<div class="row" data-log="${i}"><span class="row-ico" style="background:rgba(52,211,153,.14);color:#34d399">${iconSvg(l.missed ? 'phone-off' : 'phone')}</span><span class="row-main"><span class="row-title">${FRX.esc(l.name)}</span><span class="row-sub">${l.missed ? '未接來電 · ' : '已撥出 · '}${FRX.esc(l.number)} · ${FRX.notifyTime(l.time)}</span></span><span class="row-end">${iconSvg('phone')}</span></div>`).join('')}</div>` : U.empty('沒有通話紀錄', 'phone');
          view.querySelectorAll('[data-log]').forEach((r) => r.onclick = () => call(logs[+r.dataset.log].number, logs[+r.dataset.log].name));
        } else {
          view.innerHTML = `<div class="list">${state.contacts.map((c) => `<div class="row" data-c="${c.id}"><span class="row-ico" style="background:${c.color}22;color:${c.color}">${U.avatar(c.name, c.color, 34)}</span><span class="row-main"><span class="row-title">${FRX.esc(c.name)}</span><span class="row-sub">${FRX.esc(c.phone)}</span></span><span class="row-end">${iconSvg('phone')}</span></div>`).join('')}</div>`;
          view.querySelectorAll('[data-c]').forEach((r) => r.onclick = () => { const c = state.contacts.find((x) => x.id === r.dataset.c); if (c) call(c.phone, c.name); });
        }
      }
      function call(number, name) {
        FRX.startCall(name || number, number);
        state.callLog.unshift({ name: name || number, number, time: Date.now(), missed: false });
        state.callLog = state.callLog.slice(0, 30);
        FRX.save();
        if (tab === 'recents') render();
      }
      setTab('keypad');
    }
  });

  /* ================================ MESSAGES ============================= */
  FRX.registerApp({
    id: 'messages', name: '訊息', icon: 'message', bg: 'linear-gradient(135deg,#38bdf8,#0369a1)',
    category: '通訊', categoryLabel: '通訊', developer: 'FRX OS', coreApp: true,
    shortcuts: [{ label: '開啟 RCS 對話', icon: 'message', action: () => FRX.openApp('messages') }],
    component(root) {
      const st = FRX.state;
      let view = 'list', active = null;
      function render() {
        root.innerHTML = '';
        if (view === 'list') {
          FRX._appBack = null;
          const { body } = U.shell(root, { title: '訊息', back: false, actions: [{ id: 'new', icon: 'edit', label: '新訊息', onClick: newThread }] });
          body.innerHTML = st.threads.length ? st.threads.map((t) => {
            const last = t.messages[t.messages.length - 1];
            return `<div class="row msg-row" data-t="${t.id}"><span class="row-ico">${U.avatar(t.name, '#0e7490', 38)}</span><span class="row-main"><span class="row-title">${FRX.esc(t.name)}</span><span class="row-sub">${last ? FRX.esc((last.fromMe ? '你：' : '') + last.text) : '尚無訊息'}</span></span><span class="row-end">${last ? new Date(last.time).toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit', hour12: false }) : ''}</span></div>`;
          }).join('') : U.empty('沒有對話', 'message');
          body.querySelectorAll('[data-t]').forEach((r) => r.onclick = () => { active = st.threads.find((t) => t.id === r.dataset.t); view = 'chat'; render(); });
        } else {
          const t = active;
          const wrap = FRX.el('div', { class: 'chat' });
          wrap.innerHTML = `
            <header class="app-header"><button class="icon-btn" id="chat-back">${iconSvg('back')}</button><div class="ah-main"><h2>${FRX.esc(t.name)}</h2><div class="sub">${FRX.esc(t.phone)}</div></div><button class="icon-btn" id="chat-call">${iconSvg('phone')}</button></header>
            <div class="chat-scroll" id="chat-scroll">${t.messages.map(bubble).join('')}</div>
            <div class="chat-inputbar"><input id="chat-input" placeholder="簡訊" /><button id="chat-send">${iconSvg('send')}</button></div>`;
          root.appendChild(wrap);
          FRX._appBack = () => { view = 'list'; render(); return true; };
          wrap.querySelector('#chat-back').onclick = () => { view = 'list'; render(); };
          wrap.querySelector('#chat-call').onclick = () => FRX.startCall(t.name, t.phone);
          const input = wrap.querySelector('#chat-input');
          const send = () => {
            const text = input.value.trim();
            if (!text) return;
            t.messages.push({ id: FRX.uid('m'), fromMe: true, text, time: Date.now() });
            input.value = ''; FRX.save(); renderChatOnly(t);
            setTimeout(() => autoReply(t), 1400 + Math.random() * 1600);
          };
          wrap.querySelector('#chat-send').onclick = send;
          input.addEventListener('keydown', (e) => { if (e.key === 'Enter') send(); });
          scrollChat();
        }
      }
      function bubble(m) {
        return `<div class="chat-line ${m.fromMe ? 'me' : 'them'}"><div class="chat-bubble">${FRX.esc(m.text)}<span class="chat-time">${new Date(m.time).toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit', hour12: false })}</span></div></div>`;
      }
      function renderChatOnly(t) {
        const scroll = root.querySelector('#chat-scroll');
        if (!scroll) return;
        scroll.innerHTML = t.messages.map(bubble).join('');
        scrollChat();
      }
      function scrollChat() { const s = root.querySelector('#chat-scroll'); if (s) s.scrollTop = s.scrollHeight; }
      function autoReply(t) {
        const replies = ['收到。', '好的，了解了。', 'FRX OS 已處理完成。', '我會轉達給開發團隊。', '這是自動回覆：目前離線，稍後回覆您。', '👍 系統運作正常。'];
        t.messages.push({ id: FRX.uid('m'), fromMe: false, text: replies[Math.floor(Math.random() * replies.length)], time: Date.now() });
        FRX.save();
        if (view === 'chat' && active && active.id === t.id) renderChatOnly(t);
        FRX.notify('messages', t.name, t.messages[t.messages.length - 1].text);
      }
      async function newThread() {
        const host = document.getElementById('dialog-host');
        const backdrop = FRX.el('div', { class: 'dialog-backdrop' });
        const dlg = FRX.el('div', { class: 'dialog' });
        dlg.innerHTML = `<h3>新訊息</h3><div class="pick-list">${st.contacts.map((c) => `<button class="pick-contact" data-c="${c.id}">${U.avatar(c.name, c.color, 30)}<span>${FRX.esc(c.name)}</span></button>`).join('')}</div><div class="dialog-actions"><button class="ghost" data-x>取消</button></div>`;
        const close = () => { backdrop.remove(); dlg.remove(); };
        backdrop.onclick = close;
        dlg.querySelector('[data-x]').onclick = close;
        dlg.querySelectorAll('[data-c]').forEach((b) => b.onclick = () => {
          const c = st.contacts.find((x) => x.id === b.dataset.c);
          close();
          let t = st.threads.find((x) => x.phone === c.phone);
          if (!t) { t = { id: FRX.uid('t'), name: c.name, phone: c.phone, messages: [] }; st.threads.unshift(t); }
          active = t; view = 'chat'; FRX.save(); render();
        });
        host.appendChild(backdrop); host.appendChild(dlg);
      }
      render();
    }
  });

  /* ================================= BROWSER ============================= */
  FRX.registerApp({
    id: 'browser', name: '瀏覽器', icon: 'browser', bg: 'linear-gradient(135deg,#818cf8,#1d4ed8)',
    category: '通訊', categoryLabel: '網路', developer: 'FRX OS', coreApp: true, keywords: 'chrome safari web 網頁',
    shortcuts: [{ label: '開啟 FRX 官方網站', icon: 'browser', action: () => FRX.openApp('browser', { url: 'https://frx-2026.vercel.app/' }) }],
    component(root, params) {
      const st = FRX.state;
      if (!st.browser) st.browser = { history: [], bookmarks: [], tabs: [] };
      let tabs = st.browser.tabs.length ? st.browser.tabs : [{ url: '', title: '首頁' }];
      let tabIndex = 0;
      let showTabs = false;
      let immersive = false;
      let url = (params && params.url) || tabs[tabIndex].url || '';

      root.innerHTML = `
        <div class="browser">
          <div class="browser-bar">
            <button class="bb-tab" id="bb-tab">${iconSvg('grid')}<span id="bb-tab-count">1</span></button>
            <div class="bb-address"><span data-ssl id="bb-ssl">${iconSvg('search')}</span><input id="bb-url" placeholder="搜尋或輸入網址" value="${FRX.esc(url)}" spellcheck="false" /></div>
            <button class="bb-go" id="bb-go">${iconSvg('chevron-right')}</button>
            <button class="bb-menu" id="bb-menu">${iconSvg('list')}</button>
          </div>
          <div id="browser-tabs" class="browser-tabs hidden"></div>
          <div id="browser-view" class="browser-view"></div>
        </div>`;

      const view = root.querySelector('#browser-view');
      const addr = root.querySelector('#bb-url');

      function tab() { return tabs[tabIndex] || tabs[0]; }
      function persist() {
        tab().url = url;
        st.browser.tabs = tabs.map((t) => ({ url: t.url, title: t.title }));
        FRX.save();
      }
      function renderTabs() {
        const host = root.querySelector('#browser-tabs');
        host.classList.toggle('hidden', !showTabs);
        host.innerHTML = tabs.map((t, i) => `<div class="btab ${i === tabIndex ? 'active' : ''}" data-tab="${i}"><span>${FRX.esc(t.title || '新分頁')}</span><button data-close="${i}">${iconSvg('close')}</button></div>`).join('') + `<button class="btab-new" id="btab-new">${iconSvg('plus')}</button>`;
        host.querySelectorAll('[data-tab]').forEach((el) => el.onclick = (e) => { if (e.target.closest('[data-close]')) return; tabIndex = +el.dataset.tab; url = tab().url; addr.value = url; showTabs = false; renderTabs(); renderPage(); });
        host.querySelectorAll('[data-close]').forEach((el) => el.onclick = (e) => {
          e.stopPropagation();
          const i = +el.dataset.close;
          tabs.splice(i, 1);
          if (!tabs.length) tabs.push({ url: '', title: '首頁' });
          tabIndex = Math.max(0, Math.min(tabIndex, tabs.length - 1));
          url = tab().url; addr.value = url; persist(); renderTabs(); renderPage();
        });
        const nb = host.querySelector('#btab-new');
        if (nb) nb.onclick = () => { tabs.push({ url: '', title: '新分頁' }); tabIndex = tabs.length - 1; url = ''; addr.value = ''; showTabs = false; persist(); renderTabs(); renderPage(); };
        root.querySelector('#bb-tab-count').textContent = tabs.length;
      }
      function normalize(q) {
        q = (q || '').trim();
        if (!q) return '';
        if (/^(https?|ftp|file):\/\//i.test(q)) return q;
        if (/^[\w-]+(\.[\w-]+)+(\/.*)?$/.test(q)) return 'https://' + q;
        return 'https://www.google.com/search?q=' + encodeURIComponent(q);
      }
      function renderPage() {
        const u = url;
        const ssl = root.querySelector('#bb-ssl');
        const host = root.querySelector('#browser-view');
        if (!u) {
          if (ssl) ssl.innerHTML = iconSvg('search');
          host.innerHTML = `
            <div class="browser-start">
              <div class="bs-logo">${iconSvg('hub')}</div>
              <div class="bs-title">FRX Browser</div>
              <div class="bs-sub">離線優先 · 由 FRX OS 提供</div>
              <div class="bs-shortcuts">${st.browser.bookmarks.map((b, i) => `<button class="bs-shortcut" data-bm="${i}"><span class="bs-sq">${iconSvg('browser')}</span><span>${FRX.esc(b.title)}</span></button>`).join('')}
                <button class="bs-shortcut" data-bm="frx"><span class="bs-sq" style="background:linear-gradient(135deg,#0ea5e9,#10b981)">${iconSvg('hub')}</span><span>FRX Hub</span></button>
                <button class="bs-shortcut" data-bm="settings"><span class="bs-sq" style="background:linear-gradient(135deg,#475569,#1e293b)">${iconSvg('settings')}</span><span>設定</span></button>
              </div>
              <div class="bs-history">
                <div class="bs-h-title">最近造訪</div>
                ${st.browser.history.length ? st.browser.history.slice(0, 5).map((h, i) => `<button class="bs-h-row" data-hist="${i}">${iconSvg('clock')}<span>${FRX.esc(h.title || h.url)}</span></button>`).join('') : `<div class="bs-h-empty">尚無瀏覽紀錄</div>`}
              </div>
              <div class="bs-pwa">${iconSvg('plus')} 在 Safari 中選擇「加入主畫面」即可全螢幕使用。</div>
            </div>`;
          host.querySelectorAll('[data-bm]').forEach((b) => b.onclick = () => {
            const key = b.dataset.bm;
            if (key === 'frx') return navigate('https://frx-2026.vercel.app/');
            if (key === 'settings') { FRX.openApp('settings'); return; }
            navigate(st.browser.bookmarks[+key].url);
          });
          host.querySelectorAll('[data-hist]').forEach((b) => b.onclick = () => navigate(st.browser.history[+b.dataset.hist].url));
          return;
        }
        if (ssl) ssl.innerHTML = iconSvg('lock');
        if (!navigator.onLine && /^https?:/i.test(u)) {
          host.innerHTML = `<div class="browser-offline">${iconSvg('wifi')}<h3>沒有網際網路連線</h3><p>您目前處於離線狀態。FRX OS 的內建應用程式仍可正常使用。</p><button class="btn" id="bo-retry">重試</button></div>`;
          host.querySelector('#bo-retry').onclick = () => renderPage();
          return;
        }
        host.innerHTML = `<iframe id="browser-iframe" src="${FRX.esc(u)}" allow="camera; microphone; fullscreen; autoplay; clipboard-write; geolocation" referrerpolicy="no-referrer"></iframe>
          <div class="browser-note" id="browser-note">若頁面無法顯示，表示網站拒絕被嵌入。 <button id="bo-ext">於新分頁開啟</button></div>`;
        const ext = host.querySelector('#bo-ext');
        if (ext) ext.onclick = () => window.open(u, '_blank', 'noopener');
        const iframe = host.querySelector('#browser-iframe');
        iframe.addEventListener('load', () => { try { const t = iframe.contentDocument && iframe.contentDocument.title; if (t) { tab().title = t; renderTabs(); } } catch (e) {} });
      }
      function navigate(raw) {
        const u = normalize(raw);
        if (!u) return;
        url = u; addr.value = u;
        tab().url = u;
        try { tab().title = new URL(u).hostname.replace(/^www\./, ''); } catch (e) { tab().title = u; }
        st.browser.history.unshift({ url: u, title: tab().title, time: Date.now() });
        st.browser.history = st.browser.history.slice(0, 50);
        persist(); renderTabs(); renderPage();
        FRX.sound('tap');
      }
      root.querySelector('#bb-go').onclick = () => navigate(addr.value);
      addr.addEventListener('keydown', (e) => { if (e.key === 'Enter') { navigate(addr.value); addr.blur(); } });
      root.querySelector('#bb-tab').onclick = () => { showTabs = !showTabs; renderTabs(); };
      root.querySelector('#bb-menu').onclick = () => {
        FRX.dialog({
          title: '瀏覽器選單',
          body: '<div style="display:flex;flex-direction:column;gap:6px">' +
            `<button class="menu-line" data-m="bookmark">${iconSvg('star')} 加入書籤</button>` +
            `<button class="menu-line" data-m="fullscreen">${iconSvg('grid')} ${immersive ? '退出全螢幕' : '全螢幕模式'}</button>` +
            `<button class="menu-line" data-m="external">${iconSvg('share')} 在外部瀏覽器開啟</button>` +
            `<button class="menu-line" data-m="history">${iconSvg('trash')} 清除瀏覽資料</button>` +
            `<button class="menu-line" data-m="install">${iconSvg('plus')} 加入主畫面說明</button></div>`,
          actions: [{ label: '關閉', value: null, ghost: true }]
        });
        document.querySelectorAll('.menu-line').forEach((b) => b.addEventListener('click', () => {
          const m = b.dataset.m;
          document.querySelectorAll('.dialog,.dialog-backdrop').forEach((d) => d.remove());
          if (m === 'bookmark') { if (url) { st.browser.bookmarks.unshift({ title: tab().title || url, url }); FRX.save(); FRX.toast('已加入書籤', 'star'); } }
          if (m === 'fullscreen') { immersive = !immersive; FRX.setImmersive(immersive); FRX.toast(immersive ? '全螢幕模式' : '已退出全螢幕', 'grid'); }
          if (m === 'external' && url) window.open(url, '_blank', 'noopener');
          if (m === 'history') { st.browser.history = []; FRX.save(); FRX.toast('已清除瀏覽紀錄', 'trash'); renderPage(); }
          if (m === 'install') FRX.alert('加入主畫面', '在 iOS Safari：點下方分享圖示 → 「加入主畫面」。<br><br>在 Android Chrome：右上角選單 → 「安裝應用程式」。<br><br>加入後可全螢幕使用，並支援相機與通知。');
        }));
      };
      renderTabs();
      renderPage();
      return () => { persist(); if (immersive) FRX.setImmersive(false); };
    }
  });
})();
