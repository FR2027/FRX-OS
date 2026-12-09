/* FRX OS · Settings */
(function () {
  const FRX = window.FRX;
  const U = FRX.ui;

  FRX.registerApp({
    id: 'settings', name: '設定', icon: 'settings', bg: 'linear-gradient(135deg,#64748b,#1e293b)',
    category: '系統', categoryLabel: '系統', developer: 'FRX OS', coreApp: true,
    shortcuts: [{ label: '螢幕鎖定與密碼', icon: 'lock', action: () => FRX.openApp('settings', { section: 'security' }) }, { label: 'Wi-Fi 與網路', icon: 'wifi', action: () => FRX.openApp('settings', { section: 'network' }) }],
    component(root, params) {
      const st = FRX.state;
      let section = (params && params.section) || null;
      let versionTaps = 0;

      const row = (icon, color, title, sub, sec, end) => `<div class="row" data-sec="${sec || ''}"><span class="row-ico" style="background:${color}1f;color:${color}">${iconSvg(icon)}</span><span class="row-main"><span class="row-title">${title}</span>${sub ? `<span class="row-sub">${sub}</span>` : ''}</span><span class="row-end">${end || iconSvg('chevron-right')}</span></div>`;
      const sw = (on) => `<span class="switch ${on ? 'on' : ''}"></span>`;
      const head = (title, onBack) => U.shell(root, { title, onBack: onBack || (() => { section = null; FRX._appBack = null; render(); }) });
      const bindSwitch = (host, sel, get, set) => {
        host.querySelectorAll(sel).forEach((r) => r.addEventListener('click', () => {
          const v = !get();
          set(v);
          FRX.sound('tap'); FRX.save();
          r.querySelector('.switch').classList.toggle('on', v);
          if (r.dataset.rerender) render();
          FRX.applyTheme();
        }));
      };

      function render() {
        root.innerHTML = '';
        if (!section) { FRX._appBack = null; renderRoot(); return; }
        FRX._appBack = () => { section = null; FRX._appBack = null; render(); return true; };
        renderSection(section);
      }

      function renderRoot() {
        root.innerHTML = `<header class="app-header"><div class="ah-main"><h2>設定</h2></div></header><div class="app-body">
          <div class="search-bar">${iconSvg('search')}<input placeholder="搜尋設定" id="set-search" /></div>
          <div class="settings-profile">
            <div class="sp-avatar">${U.avatar(st.device.owner, '#0e7490', 52)}</div>
            <div class="sp-main"><b>${FRX.esc(st.device.owner)}</b><span>${FRX.esc(st.device.name)} · FRX 帳戶</span></div>
            <span class="sp-badge">${iconSvg('fingerprint')}</span>
          </div>
          <div class="list" id="set-list">
            ${row('wifi', '#4fc3f7', '網路與網際網路', `Wi-Fi${st.wifi ? '、行動網路' : ' 已關閉'}${st.airplane ? '、飛航模式' : ''}`, 'network')}
            ${row('bluetooth', '#60a5fa', '已連接的裝置', st.bluetooth ? '藍牙已開啟' : '藍牙已關閉', 'devices')}
            ${row('store', '#34d399', '應用程式', `${st.installed.length} 個應用程式`, 'apps')}
            ${row('message', '#fbbf24', '通知', `${st.notifications.length} 則未讀`, 'notifications')}
            ${row('volume', '#a78bfa', '音效與震動', `媒體音量 ${st.volume}%`, 'sound')}
            ${row('brightness', '#f97316', '顯示', `亮度 ${st.brightness}% · ${st.dark ? '深色主題' : '淺色主題'}`, 'display')}
            ${row('image', '#f472b6', '桌布與樣式', FRX.WALLPAPERS.find((w) => w.id === st.wallpaper)?.name || '', 'style')}
            ${row('lock', '#ff6b6b', '安全性與隱私', st.security.method === 'none' ? '滑動解鎖' : { pin: 'PIN 碼', password: '密碼', pattern: '圖形鎖' }[st.security.method], 'security')}
            ${row('location', '#22d3ee', '位置', st.location ? '已開啟' : '已關閉', 'location')}
            ${row('saver', '#3ddc84', '電池', `${Math.round(FRX.battery.level)}%${st.batterySaver ? ' · 省電模式' : ''}`, 'battery')}
            ${row('download', '#94a3b8', '儲存空間', 'NVRAM + IndexedDB', 'storage')}
            ${row('settings', '#818cf8', '系統', `手勢導覽 · FRX OS 16`, 'system')}
            ${row('info', '#7dd3fc', '關於手機', `${st.device.name}`, 'about')}
            ${row('refresh', '#ff9c9c', '重設選項', '恢復原廠設定', 'reset')}
          </div>
        </div>`;
        const search = root.querySelector('#set-search');
        search.addEventListener('input', () => {
          const q = search.value.trim().toLowerCase();
          root.querySelectorAll('#set-list .row').forEach((r) => { r.style.display = r.textContent.toLowerCase().includes(q) ? '' : 'none'; });
        });
        root.querySelectorAll('[data-sec]').forEach((r) => r.onclick = () => { section = r.dataset.sec; render(); });
      }

      function renderSection(sec) {
        if (sec === 'network') {
          const { body } = head('網路與網際網路');
          const nets = ['FRX-Office-5G', 'FRX-Guest', 'Home-2.4G', 'TP-Link_8821'];
          body.innerHTML = `<div class="list">
            <div class="row" data-t="wifi"><span class="row-ico" style="background:#4fc3f71f;color:#4fc3f7">${iconSvg('wifi')}</span><span class="row-main"><span class="row-title">Wi-Fi</span><span class="row-sub">${st.wifi ? '已連線至 FRX-Office-5G' : '已關閉'}</span></span><span class="row-end">${sw(st.wifi)}</span></div>
            <div class="row" data-t="airplane"><span class="row-ico" style="background:#fbbf241f;color:#fbbf24">${iconSvg('airplane')}</span><span class="row-main"><span class="row-title">飛航模式</span></span><span class="row-end">${sw(st.airplane)}</span></div>
            <div class="row" data-t="hotspot"><span class="row-ico" style="background:#a78bfa1f;color:#a78bfa">${iconSvg('hotspot')}</span><span class="row-main"><span class="row-title">無線基地台</span><span class="row-sub">${st.hotspot ? 'FRX-Hotspot 已開啟' : '已關閉'}</span></span><span class="row-end">${sw(st.hotspot)}</span></div>
          </div>
          ${st.wifi ? `<div class="app-section-title">可用網路</div><div class="list">${nets.map((n, i) => `<div class="row" data-net="${n}"><span class="row-ico" style="background:rgba(255,255,255,.06);color:#9aa6b2">${iconSvg('wifi')}</span><span class="row-main"><span class="row-title">${n}</span><span class="row-sub">${i === 0 ? '已連線 · 已加密' : '已加密'}</span></span><span class="row-end">${i === 0 ? iconSvg('check') : iconSvg('lock')}</span></div>`).join('')}</div>` : ''}`;
          bindSwitch(body, '[data-t="wifi"]', () => st.wifi, (v) => { st.wifi = v; if (v) st.airplane = false; FRX.renderStatusBar(); });
          bindSwitch(body, '[data-t="airplane"]', () => st.airplane, (v) => { st.airplane = v; if (v) { st.wifi = false; st.bluetooth = false; } FRX.renderStatusBar(); section = 'network'; });
          bindSwitch(body, '[data-t="hotspot"]', () => st.hotspot, (v) => { st.hotspot = v; });
          body.querySelectorAll('[data-net]').forEach((r) => r.onclick = () => {
            const n = r.dataset.net;
            if (!st.wifi) { FRX.toast('請先開啟 Wi-Fi', 'wifi'); return; }
            st.connectedNetwork = n;
            FRX.toast('已連線至 ' + n, 'wifi'); FRX.save();
            body.querySelectorAll('[data-net] .row-sub').forEach((s) => s.textContent = '已加密');
            const sub = r.querySelector('.row-sub'); if (sub) sub.textContent = '已連線 · 已加密';
            const end = r.querySelector('.row-end'); if (end) end.innerHTML = iconSvg('check');
          });
        } else if (sec === 'devices') {
          const { body } = head('已連接的裝置');
          const devs = [['WF-1000XM5 耳機', '音訊 · 已連線', 'volume'], ['FRX Watch', '穿戴裝置 · 已配對', 'clock'], ['MacBook Pro', '電腦 · 未連線', 'terminal'], ['車用音響', '音訊 · 已配對', 'music']];
          body.innerHTML = `<div class="list"><div class="row" data-t="bt"><span class="row-ico" style="background:#60a5fa1f;color:#60a5fa">${iconSvg('bluetooth')}</span><span class="row-main"><span class="row-title">藍牙</span><span class="row-sub">${st.bluetooth ? '已開啟 · 可被偵測' : '已關閉'}</span></span><span class="row-end">${sw(st.bluetooth)}</span></div></div>
            <div class="app-section-title">已儲存的裝置</div>
            <div class="list">${devs.map(([n, s, ic]) => `<div class="row"><span class="row-ico" style="background:rgba(255,255,255,.06);color:#9aa6b2">${iconSvg(ic)}</span><span class="row-main"><span class="row-title">${n}</span><span class="row-sub">${s}</span></span><span class="row-end">${iconSvg('chevron-right')}</span></div>`).join('')}</div>
            <div class="btn-row" style="margin-top:14px"><button class="btn ghost" id="dev-cast">${iconSvg('cast')} 投放</button><button class="btn ghost" id="dev-pair">${iconSvg('plus')} 配對新裝置</button></div>`;
          bindSwitch(body, '[data-t="bt"]', () => st.bluetooth, (v) => { st.bluetooth = v; FRX.renderStatusBar(); });
          body.querySelector('#dev-pair').onclick = () => FRX.toast('正在搜尋附近的裝置…', 'bluetooth');
          body.querySelector('#dev-cast').onclick = () => FRX.toast('沒有可投放的裝置', 'cast');
        } else if (sec === 'apps') {
          const { body } = head('應用程式');
          body.innerHTML = `<div class="list">${st.installed.map((id) => { const a = FRX.getApp(id); if (!a) return ''; return `<div class="row" data-app="${id}"><span class="row-ico" style="background:${a.bg}">${appIconSvg(a)}</span><span class="row-main"><span class="row-title">${FRX.esc(a.name)}</span><span class="row-sub">${FRX.esc(a.developer || 'FRX OS')} · v16.0</span></span><span class="row-end">${iconSvg('chevron-right')}</span></div>`; }).join('')}</div>`;
          body.querySelectorAll('[data-app]').forEach((r) => r.onclick = () => appInfo(r.dataset.app));
        } else if (sec === 'notifications') {
          const { body } = head('通知');
          body.innerHTML = `<div class="list">${st.notifications.length ? st.notifications.map((n) => { const a = FRX.getApp(n.app) || {}; return `<div class="row"><span class="row-ico" style="background:${(a.bg || '#333')}">${iconSvg(a.icon || 'info')}</span><span class="row-main"><span class="row-title">${FRX.esc(n.title)}</span><span class="row-sub">${FRX.esc(a.name || '')} · ${FRX.esc(n.body)}</span></span><span class="row-end">${FRX.notifyTime(n.time)}</span></div>`; }).join('') : U.empty('沒有通知', 'message')}</div>
            <div class="btn-row" style="margin-top:12px"><button class="btn ghost" id="nt-test">傳送測試通知</button><button class="btn danger" id="nt-clear">清除全部</button></div>`;
          body.querySelector('#nt-test').onclick = () => FRX.notify('messages', '測試通知', '通知系統運作正常');
          body.querySelector('#nt-clear').onclick = () => { st.notifications = []; FRX.save(); FRX.renderNotifications(); FRX.renderStatusBar(); render(); };
        } else if (sec === 'sound') {
          const { body } = head('音效與震動');
          body.innerHTML = `<div class="card"><div class="shade-slider-row"><span>${iconSvg('volume')}</span><input id="snd-vol" type="range" min="0" max="100" value="${st.volume}" /><b id="snd-vol-val">${st.volume}%</b></div></div>
            <div class="list" style="margin-top:10px"><div class="row" data-t="silent"><span class="row-ico" style="background:#a78bfa1f;color:#a78bfa">${iconSvg('volume-mute')}</span><span class="row-main"><span class="row-title">靜音模式</span><span class="row-sub">${st.silent ? '已開啟' : '已關閉'}</span></span><span class="row-end">${sw(st.silent)}</span></div>
            <div class="row" data-t="vibrate"><span class="row-ico" style="background:#3ddc841f;color:#3ddc84">${iconSvg('vibrate')}</span><span class="row-main"><span class="row-title">觸覺回饋</span><span class="row-sub">點按時震動</span></span><span class="row-end">${sw(!st.silent)}</span></div></div>
            <div class="app-section-title">鈴聲</div><div class="list">${[['FRX 預設鈴聲', 'notify'], ['量子音調', 'unlock'], ['清脆提示', 'click']].map(([n, s]) => `<div class="row" data-ring="${s}"><span class="row-ico" style="background:rgba(255,255,255,.06);color:#9aa6b2">${iconSvg('music')}</span><span class="row-main"><span class="row-title">${n}</span></span><span class="row-end">${iconSvg('play')}</span></div>`).join('')}</div>`;
          const vol = body.querySelector('#snd-vol');
          vol.oninput = () => { FRX.setVolume(vol.value); body.querySelector('#snd-vol-val').textContent = vol.value + '%'; };
          vol.onchange = () => FRX.setVolume(vol.value, true);
          bindSwitch(body, '[data-t="silent"]', () => st.silent, (v) => { st.silent = v; });
          body.querySelectorAll('[data-ring]').forEach((r) => r.onclick = () => FRX.sound(r.dataset.ring));
        } else if (sec === 'display') {
          const { body } = head('顯示');
          body.innerHTML = `<div class="card"><div class="shade-slider-row"><span>${iconSvg('brightness')}</span><input id="disp-bright" type="range" min="15" max="100" value="${st.brightness}" /><b id="disp-bright-val">${st.brightness}%</b></div></div>
            <div class="list" style="margin-top:10px">
              <div class="row" data-t="dark"><span class="row-ico" style="background:#4fc3f71f;color:#4fc3f7">${iconSvg('dark')}</span><span class="row-main"><span class="row-title">深色主題</span><span class="row-sub">${st.dark ? '已開啟' : '已關閉'}</span></span><span class="row-end">${sw(st.dark)}</span></div>
              <div class="row" data-t="screensaver"><span class="row-ico" style="background:#f973161f;color:#f97316">${iconSvg('clock')}</span><span class="row-main"><span class="row-title">螢幕逾時</span><span class="row-sub">30 秒</span></span><span class="row-end">${iconSvg('chevron-right')}</span></div>
            </div>
            <div class="app-section-title">圖示與版面</div>
            <div class="card"><div class="hep-shapes">${['28%', '50%', '14%'].map((s) => `<button data-shape="${s}" class="${st.iconShape === s ? 'active' : ''}">${{ '28%': '圓角', '50%': '圓形', '14%': '方形' }[s]}</button>`).join('')}</div>
            <div class="hep-shapes" style="margin-top:8px">${[4, 5].map((g) => `<button data-grid="${g}" class="${st.gridCols === g ? 'active' : ''}">${g} 欄網格</button>`).join('')}</div></div>`;
          const br = body.querySelector('#disp-bright');
          br.oninput = () => { FRX.setBrightness(br.value); body.querySelector('#disp-bright-val').textContent = br.value + '%'; };
          bindSwitch(body, '[data-t="dark"]', () => st.dark, (v) => { st.dark = v; document.body.classList.toggle('light', !v); });
          body.querySelectorAll('[data-shape]').forEach((b) => b.onclick = () => { st.iconShape = b.dataset.shape; FRX.applyTheme(); FRX.save(); render(); });
          body.querySelectorAll('[data-grid]').forEach((b) => b.onclick = () => { st.gridCols = +b.dataset.grid; FRX.save(); FRX.renderHome(); render(); });
        } else if (sec === 'style') {
          const { body } = head('桌布與樣式');
          body.innerHTML = `<div class="app-section-title">桌布</div><div class="wp-grid">${FRX.WALLPAPERS.map((w) => `<button class="wp-cell ${st.wallpaper === w.id && !st.customWallpaper ? 'active' : ''}" data-wp="${w.id}" style="background:${w.css}"><span>${w.name}</span></button>`).join('')}</div>
            <div class="app-section-title">強調色</div><div class="accent-row">${FRX.ACCENTS.map((c) => `<button class="accent-dot ${st.accent === c ? 'active' : ''}" data-accent="${c}" style="background:${c}"></button>`).join('')}</div>
            <button class="btn ghost" id="style-reset-wp" style="margin-top:10px">${iconSvg('refresh')} 使用預設桌布</button>`;
          body.querySelectorAll('[data-wp]').forEach((b) => b.onclick = () => { st.wallpaper = b.dataset.wp; st.customWallpaper = null; FRX.applyTheme(); FRX.save(); render(); });
          body.querySelectorAll('[data-accent]').forEach((b) => b.onclick = () => { st.accent = b.dataset.accent; FRX.applyTheme(); FRX.save(); render(); });
          body.querySelector('#style-reset-wp').onclick = () => { st.customWallpaper = null; FRX.applyTheme(); FRX.save(); render(); };
        } else if (sec === 'security') {
          const { body } = head('安全性與隱私');
          body.innerHTML = `<div class="list"><div class="row"><span class="row-ico" style="background:#ff6b6b1f;color:#ff6b6b">${iconSvg('lock')}</span><span class="row-main"><span class="row-title">螢幕鎖定</span><span class="row-sub">目前：${{ none: '滑動解鎖', pin: 'PIN 碼', pattern: '圖形鎖', password: '密碼' }[st.security.method]}</span></span><span class="row-end"></span></div></div>
            <div class="field" style="margin-top:12px"><span>鎖定方式</span><select id="sec-method"><option value="none">無（滑動解鎖）</option><option value="pin">PIN 碼</option><option value="pattern">圖形鎖</option><option value="password">密碼</option></select></div>
            <div class="field"><span>解鎖碼（PIN 4-6 位 / 圖形節點 / 密碼）</span><input id="sec-secret" placeholder="輸入新的解鎖碼" /></div>
            <button class="btn" id="sec-save">${iconSvg('check')} 儲存鎖定設定</button>
            <div class="list" style="margin-top:14px"><div class="row" data-t="fp"><span class="row-ico" style="background:#4fc3f71f;color:#4fc3f7">${iconSvg('fingerprint')}</span><span class="row-main"><span class="row-title">指紋解鎖</span><span class="row-sub">按住鎖定畫面的指紋圖示即可解鎖</span></span><span class="row-end">${sw(st.fingerprintEnabled !== false)}</span></div>
            <div class="row" data-t="locknow"><span class="row-ico" style="background:#fbbf241f;color:#fbbf24">${iconSvg('lock')}</span><span class="row-main"><span class="row-title">立即鎖定螢幕</span></span><span class="row-end">${iconSvg('chevron-right')}</span></div></div>
            <div class="app-section-title">隱私</div>
            <div class="list"><div class="row"><span class="row-ico" style="background:#3ddc841f;color:#3ddc84">${iconSvg('location')}</span><span class="row-main"><span class="row-title">位置資訊</span></span><span class="row-end">${sw(st.location)}</span></div>
            <div class="row"><span class="row-ico" style="background:#a78bfa1f;color:#a78bfa">${iconSvg('info')}</span><span class="row-main"><span class="row-title">隱私權儀表板</span><span class="row-sub">所有資料皆儲存在本機，不會上傳</span></span></div></div>`;
          const sel = body.querySelector('#sec-method'), inp = body.querySelector('#sec-secret');
          sel.value = st.security.method;
          sel.onchange = () => { inp.placeholder = sel.value === 'pattern' ? '例如 1236（節點 1-9）' : sel.value === 'password' ? '輸入密碼' : '輸入 4-6 位數字'; inp.inputMode = sel.value === 'pin' ? 'numeric' : 'text'; };
          body.querySelector('#sec-save').onclick = () => {
            const m = sel.value, v = inp.value.trim();
            if (m !== 'none' && !v) { FRX.toast('請輸入解鎖碼', 'warning'); return; }
            st.security.method = m;
            if (m === 'pin') st.security.pin = /^\d{4,6}$/.test(v) ? v : '1234';
            if (m === 'password') st.security.password = v;
            if (m === 'pattern') { const arr = v.split('').map(Number).filter((n) => n >= 1 && n <= 9); st.security.pattern = arr.length >= 4 ? arr : [1, 2, 3, 6]; }
            FRX.save(); FRX.toast('已儲存鎖定設定', 'check'); render();
          };
          bindSwitch(body, '[data-t="fp"]', () => st.fingerprintEnabled !== false, (v) => { st.fingerprintEnabled = v; });
          body.querySelector('[data-t="locknow"]').onclick = () => { FRX.lockDevice(); };
        } else if (sec === 'location') {
          const { body } = head('位置');
          body.innerHTML = `<div class="list"><div class="row" data-t="loc"><span class="row-ico" style="background:#22d3ee1f;color:#22d3ee">${iconSvg('location')}</span><span class="row-main"><span class="row-title">使用位置</span><span class="row-sub">${st.location ? '高精度 · 已開啟' : '已關閉'}</span></span><span class="row-end">${sw(st.location)}</span></div></div>
            <div class="app-section-title">最近要求位置資訊的應用程式</div><div class="list">${[['地圖', 'maps'], ['天氣', 'weather'], ['相機', 'camera']].map(([n, id]) => `<div class="row"><span class="row-ico" style="background:${FRX.getApp(id).bg}">${iconSvg(FRX.getApp(id).icon)}</span><span class="row-main"><span class="row-title">${n}</span><span class="row-sub">允許使用位置</span></span><span class="row-end">${iconSvg('check')}</span></div>`).join('')}</div>`;
          bindSwitch(body, '[data-t="loc"]', () => st.location, (v) => { st.location = v; FRX.renderStatusBar(); });
        } else if (sec === 'battery') {
          const { body } = head('電池');
          body.innerHTML = `<div class="card battery-card"><div class="battery-big">${Math.round(FRX.battery.level)}<span>%</span></div><div class="muted tiny">${FRX.battery.charging ? '充電中' : '預估剩餘 1 天 6 小時'}</div><div class="battery-bar"><i style="width:${FRX.battery.level}%"></i></div></div>
            <div class="list" style="margin-top:10px"><div class="row" data-t="saver"><span class="row-ico" style="background:#3ddc841f;color:#3ddc84">${iconSvg('saver')}</span><span class="row-main"><span class="row-title">省電模式</span><span class="row-sub">限制背景活動以延長電池壽命</span></span><span class="row-end">${sw(st.batterySaver)}</span></div></div>
            <div class="app-section-title">耗電量</div><div class="list">${[['螢幕', 46], ['FRX 系統', 18], ['瀏覽器', 12], ['音樂', 8], ['其他', 16]].map(([n, p]) => `<div class="row"><span class="row-main"><span class="row-title">${n}</span><span class="row-sub">${p}%</span></span><span class="row-end" style="width:110px"><span class="usage-bar"><i style="width:${p}%"></i></span></span></div>`).join('')}</div>`;
          bindSwitch(body, '[data-t="saver"]', () => st.batterySaver, (v) => { st.batterySaver = v; });
        } else if (sec === 'storage') {
          const { body } = head('儲存空間');
          body.innerHTML = `<div class="card"><div class="muted tiny">內部儲存空間</div><div class="storage-bar" style="margin-top:10px"><i style="width:36%"></i><i style="width:18%"></i><i style="width:9%"></i></div><div class="storage-legend"><span><i style="background:#4fc3f7"></i>系統 184 GB</span><span><i style="background:#3ddc84"></i>應用程式 92 GB</span><span><i style="background:#fbbf24"></i>媒體 46 GB</span><span><i style="background:#334155"></i>可用 328 GB</span></div></div>
            <div class="list" style="margin-top:10px"><div class="row"><span class="row-ico" style="background:#4fc3f71f;color:#4fc3f7">${iconSvg('image')}</span><span class="row-main"><span class="row-title">相片與影片</span><span class="row-sub">${st.photos.length} 個媒體項目</span></span></div>
            <div class="row"><span class="row-ico" style="background:#3ddc841f;color:#3ddc84">${iconSvg('file')}</span><span class="row-main"><span class="row-title">文件與檔案</span><span class="row-sub">${Object.keys(st.files).length} 個項目</span></span></div>
            <div class="row"><span class="row-ico" style="background:#fbbf241f;color:#fbbf24">${iconSvg('notes')}</span><span class="row-main"><span class="row-title">記事與資料</span><span class="row-sub">${st.notes.length} 則記事</span></span></div></div>
            <div class="btn-row" style="margin-top:14px"><button class="btn ghost" id="sto-save">${iconSvg('download')} 立即存檔</button><button class="btn danger" id="sto-clear">${iconSvg('trash')} 清除媒體快取</button></div>`;
          body.querySelector('#sto-save').onclick = () => { FRX.saveNow(false); FRX.toast('已儲存至 NVRAM', 'check'); };
          body.querySelector('#sto-clear').onclick = async () => { if (await FRX.confirm('清除媒體快取？', '相簿中的相片與影片將被刪除。', '清除')) { st.photos = []; await FRX.clearMedia(); FRX.save(); render(); } };
        } else if (sec === 'system') {
          const { body } = head('系統');
          body.innerHTML = `<div class="app-section-title">導覽方式</div><div class="card"><div class="hep-shapes"><button data-nav="gesture" class="${st.nav === 'gesture' ? 'active' : ''}">手勢導覽</button><button data-nav="3button" class="${st.nav === '3button' ? 'active' : ''}">三按鈕</button></div>
            <div class="tiny muted" style="margin-top:8px">手勢：邊緣側滑返回 · 上滑回主畫面 · 上滑停住開啟最近應用</div></div>
            <div class="app-section-title">開機</div><div class="card"><div class="hep-shapes"><button data-boot="realistic" class="${FRX.boot.pace !== 'fast' ? 'active' : ''}">擬真開機 (~55 秒)</button><button data-boot="fast" class="${FRX.boot.pace === 'fast' ? 'active' : ''}">快速開機 (~8 秒)</button></div></div>
            <div class="app-section-title">語言與時間</div><div class="list"><div class="row" id="sys-lang"><span class="row-ico" style="background:#4fc3f71f;color:#4fc3f7">${iconSvg('browser')}</span><span class="row-main"><span class="row-title">語言</span><span class="row-sub">繁體中文（台灣）</span></span><span class="row-end">${iconSvg('chevron-right')}</span></div>
            <div class="row" id="sys-time"><span class="row-ico" style="background:#a78bfa1f;color:#a78bfa">${iconSvg('clock')}</span><span class="row-main"><span class="row-title">日期與時間</span><span class="row-sub">${FRX.fmtDate()} ${FRX.fmtTime()}</span></span><span class="row-end">${iconSvg('chevron-right')}</span></div></div>
            <div class="app-section-title">開發人員選項</div><div class="list"><div class="row" data-t="fps"><span class="row-ico" style="background:#3ddc841f;color:#3ddc84">${iconSvg('terminal')}</span><span class="row-main"><span class="row-title">FPS 效能顯示</span><span class="row-sub">在畫面上顯示更新率資訊</span></span><span class="row-end">${sw(st.devFps)}</span></div>
            <div class="row" data-t="bounds"><span class="row-ico" style="background:#fbbf241f;color:#fbbf24">${iconSvg('grid')}</span><span class="row-main"><span class="row-title">強制 GPU 轉譯</span><span class="row-sub">使用硬體加速</span></span><span class="row-end">${sw(true)}</span></div></div>`;
          body.querySelectorAll('[data-nav]').forEach((b) => b.onclick = () => { st.nav = b.dataset.nav; FRX.save(); FRX.renderNavBar(); render(); });
          body.querySelectorAll('[data-boot]').forEach((b) => b.onclick = () => { FRX.boot.pace = b.dataset.boot; st.bootPace = b.dataset.boot; FRX.save(); render(); });
          body.querySelector('#sys-lang').onclick = () => FRX.alert('語言', '此離線版本提供繁體中文（台灣）。<br>系統字型與排版已針對中文最佳化。');
          body.querySelector('#sys-time').onclick = () => { FRX.openApp('clock'); };
          bindSwitch(body, '[data-t="fps"]', () => !!st.devFps, (v) => { st.devFps = v; const b = document.getElementById('fps-badge'); if (b) b.classList.toggle('hidden', !v); });
          bindSwitch(body, '[data-t="bounds"]', () => true, () => {});
        } else if (sec === 'about') {
          const { body } = head('關於手機');
          body.innerHTML = `<div class="about-hero"><div class="about-logo">${iconSvg('hub')}</div><div class="about-name">${FRX.esc(st.device.name)}</div><div class="about-model">FRX One Ultra · FRX OS 16</div></div>
            <div class="list">
              ${[['型號', st.device.model], ['處理器', 'FRX Tensor-X2 Pro'], ['核心', st.device.kernel], ['建置編號', st.device.build], ['擁有者', st.device.owner]].map(([k, v]) => `<div class="row"><span class="row-main"><span class="row-title">${k}</span></span><span class="row-end" style="color:var(--text-dim)">${FRX.esc(v)}</span></div>`).join('')}
              <div class="row" id="about-version"><span class="row-main"><span class="row-title">Android 版本</span></span><span class="row-end" style="color:var(--text-dim)">16（Baklava）</span></div>
              <div class="row" id="about-frx"><span class="row-main"><span class="row-title">FRX OS 版本</span></span><span class="row-end" style="color:var(--text-dim)">16.0 Enterprise</span></div>
              <div class="row" id="about-web"><span class="row-main"><span class="row-title">官方網站</span></span><span class="row-end" style="color:var(--accent)">frx-2026.vercel.app</span></div>
            </div>
            <div class="about-foot">© 2026 FRX · 以 Android 開源專案為基礎打造<br>執行長 RYFN888</div>`;
          body.querySelector('#about-web').onclick = () => FRX.openApp('browser', { url: 'https://frx-2026.vercel.app/' });
          const tap = () => {
            versionTaps++;
            if (versionTaps === 3) FRX.toast('再點 ' + (7 - versionTaps) + ' 次…', 'info');
            if (versionTaps >= 7) { versionTaps = 0; FRX.alert('FRX OS 16', '<div style="text-align:center;padding:8px">' + iconSvg('hub') + '<br><br>Android 16 · Baklava<br>FRX OS Enterprise Edition<br><br>執行長 RYFN888<br>frx-2026.vercel.app</div>'); }
          };
          body.querySelector('#about-version').onclick = tap;
          body.querySelector('#about-frx').onclick = tap;
        } else if (sec === 'reset') {
          const { body } = head('重設選項');
          body.innerHTML = `<div class="card"><b>重設手機</b><p class="tiny muted" style="margin:8px 0 14px;line-height:1.6">這會移除所有個人資料、設定、應用程式資料與媒體檔案，並將 FRX OS 恢復至原廠狀態。此動作無法復原。</p>
            <div class="btn-row"><button class="btn danger" id="reset-all">${iconSvg('trash')} 恢復原廠設定</button><button class="btn ghost" id="reset-soft">${iconSvg('refresh')} 重新啟動</button></div></div>`;
          body.querySelector('#reset-all').onclick = async () => {
            if (await FRX.confirm('恢復原廠設定？', '所有儲存的資料將被永久刪除。', '立即重設')) {
              FRX.resetState();
              FRX.boot.reboot(true);
            }
          };
          body.querySelector('#reset-soft').onclick = () => FRX.boot.restart();
        }
      }

      function appInfo(id) {
        const a = FRX.getApp(id);
        if (!a) return;
        const host = document.getElementById('dialog-host');
        const bd = FRX.el('div', { class: 'dialog-backdrop' });
        const dlg = FRX.el('div', { class: 'dialog' });
        dlg.innerHTML = `<div class="ai-head"><span class="am-ico" style="background:${a.bg}">${appIconSvg(a)}</span><div><h3 style="margin:0">${FRX.esc(a.name)}</h3><span class="tiny muted">${FRX.esc(a.developer || 'FRX OS')} · v16.0</span></div></div>
          <div class="ai-stats"><span><b>12.4 MB</b><small>大小</small></span><span><b>0</b><small>權限</small></span><span><b>16</b><small>API</small></span></div>
          <div class="list"><div class="row"><span class="row-main"><span class="row-title">儲存空間與快取</span><span class="row-sub">已使用 2.1 MB</span></span><button class="row-end" id="ai-clear">清除</button></div>
          <div class="row"><span class="row-main"><span class="row-title">通知</span></span><span class="row-end"><span class="switch on"></span></span></div></div>
          <div class="dialog-actions" style="margin-top:12px"><button class="ghost" id="ai-close">關閉</button><button class="solid" id="ai-open">開啟</button>${a.coreApp ? '' : '<button class="danger" id="ai-uninstall">解除安裝</button>'}</div>`;
        const close = () => { bd.remove(); dlg.remove(); };
        bd.onclick = close;
        host.appendChild(bd); host.appendChild(dlg);
        dlg.querySelector('#ai-close').onclick = close;
        dlg.querySelector('#ai-open').onclick = () => { close(); FRX.openApp(id); };
        dlg.querySelector('#ai-clear').onclick = () => { FRX.toast('已清除快取', 'check'); };
        const un = dlg.querySelector('#ai-uninstall');
        if (un) un.onclick = async () => { close(); if (await FRX.confirm('解除安裝 ' + a.name + '？', '', '解除安裝')) { st.installed = st.installed.filter((x) => x !== id); FRX.save(); FRX.renderHome(); FRX.renderDrawer(); render(); } };
      }

      render();
    }
  });
})();
