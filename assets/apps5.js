/* FRX OS · apps part 5: Weather, Store, Compass, Converter, Terminal, FRX Hub */
(function () {
  const FRX = window.FRX;
  const U = FRX.ui;

  /* ================================ WEATHER ============================== */
  FRX.registerApp({
    id: 'weather', name: '天氣', icon: 'sun', bg: 'linear-gradient(135deg,#0284c7,#075985)',
    category: '生活', categoryLabel: '生活', developer: 'FRX OS',
    component(root) {
      const conds = [
        { name: '晴時多雲', icon: 'sun' }, { name: '多雲', icon: 'cloud' }, { name: '短暫陣雨', icon: 'rain' },
        { name: '雷陣雨', icon: 'storm' }, { name: '晴', icon: 'sun' }, { name: '有霧', icon: 'fog' }
      ];
      let base = 22 + Math.floor(Math.random() * 6);
      let cond = conds[Math.floor(Math.random() * conds.length)];
      function render() {
        root.innerHTML = '';
        const { body } = U.shell(root, { title: '天氣', back: false, actions: [{ id: 'refresh', icon: 'refresh', onClick: () => { base = 22 + Math.floor(Math.random() * 6); cond = conds[Math.floor(Math.random() * conds.length)]; render(); FRX.toast('已更新天氣', 'refresh'); } }] });
        const hours = ['現在', '13時', '14時', '15時', '16時', '17時', '18時', '19時'];
        const days = ['週三', '週四', '週五', '週六', '週日', '週一', '週二'];
        body.innerHTML = `
          <div class="weather-hero">
            <div class="weather-city">${iconSvg('location')} 新竹竹北</div>
            <div class="weather-temp">${base}°</div>
            <div class="weather-cond">${iconSvg(cond.icon)} ${cond.name}</div>
            <div class="weather-hl">最高 ${base + 4}° · 最低 ${base - 5}°</div>
            <div class="weather-detail-mini">體感溫度 ${base + 1}° · 降雨機率 ${cond.icon === 'rain' || cond.icon === 'storm' ? 72 : 8}%</div>
          </div>
          <div class="weather-hours">${hours.map((h, i) => `<div class="weather-hour"><span>${i === 0 ? '現在' : h}</span>${iconSvg(i % 4 === 2 ? 'cloud' : cond.icon)}<b>${base + [0, 1, 2, 2, 1, 0, -1, -2][i]}°</b></div>`).join('')}</div>
          <div class="app-section-title">7 日預報</div>
          <div class="list">${days.map((d, i) => {
            const hi = base + [4, 3, 5, 4, 2, 3, 6][i], lo = base - [5, 4, 5, 6, 5, 4, 6][i];
            const pct = Math.round(((hi - 6) / 40) * 100);
            return `<div class="row"><span class="row-main"><span class="row-title">${d}</span></span><span class="row-end" style="flex:1;justify-content:center">${iconSvg(i === 2 || i === 5 ? 'rain' : 'sun')}</span><span class="row-end" style="width:90px;justify-content:flex-end"><span class="muted">${lo}°</span><span class="w-bar"><i style="width:${Math.min(100, pct)}%"></i></span><b>${hi}°</b></span></div>`;
          }).join('')}</div>
          <div class="app-section-title">詳細資訊</div>
          <div class="grid-2">
            ${[['濕度', 68 + '%', 'cloud'], ['風速', '東北風 12 km/h', 'airplane'], ['紫外線', '中等 4', 'sun'], ['氣壓', '1013 hPa', 'saver'], ['日出', '06:21', 'sun'], ['日落', '17:36', 'dark']].map(([t, v, ic]) => `<div class="card weather-cell"><span>${iconSvg(ic)}</span><div><b>${v}</b><small>${t}</small></div></div>`).join('')}
          </div>`;
      }
      render();
    }
  });

  /* ================================= STORE =============================== */
  FRX.registerApp({
    id: 'store', name: 'FRX Store', icon: 'store', bg: 'linear-gradient(135deg,#10b981,#047857)',
    category: '系統', categoryLabel: '系統', developer: 'FRX OS', coreApp: true,
    component(root) {
      const st = FRX.state;
      let q = '';
      function render() {
        root.innerHTML = '';
        const { body } = U.shell(root, { title: 'FRX Store', back: false, actions: [{ id: 'search', icon: 'search', onClick: () => { const s = root.querySelector('#store-search'); if (s) s.focus(); } }] });
        const all = FRX.appList().filter((a) => !a.hidden);
        const list = all.filter((a) => (a.name + ' ' + a.id + ' ' + (a.keywords || '')).toLowerCase().includes(q.toLowerCase()));
        body.innerHTML = `
          <div class="search-bar">${iconSvg('search')}<input id="store-search" placeholder="搜尋應用程式" value="${FRX.esc(q)}" /></div>
          <div class="store-hero">
            <div class="store-hero-ico">${iconSvg('hub')}</div>
            <div class="store-hero-text"><div class="sh-tag">FRX OS 精選</div><div class="sh-title">打造你的行動系統</div><div class="sh-sub">全部應用程式皆可離線使用 · 無追蹤</div></div>
          </div>
          <div class="app-section-title">應用程式 · ${list.length}</div>
          <div class="list">${list.map((a) => {
            const installed = st.installed.includes(a.id);
            return `<div class="row" data-app="${a.id}"><span class="row-ico" style="background:${a.bg}">${appIconSvg(a)}</span><span class="row-main"><span class="row-title">${FRX.esc(a.name)}</span><span class="row-sub">${FRX.esc(a.developer || 'FRX OS')} · ${a.category}</span></span><span class="row-end"><button class="btn small ${installed ? 'ghost' : ''}" data-install="${a.id}">${installed ? '解除安裝' : '安裝'}</button></span></div>`;
          }).join('')}</div>`;
        body.querySelector('#store-search').addEventListener('input', (e) => { q = e.target.value; render(); const i = root.querySelector('#store-search'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } });
        body.querySelectorAll('[data-install]').forEach((b) => b.onclick = async (e) => {
          e.stopPropagation();
          const id = b.dataset.install;
          if (st.installed.includes(id)) {
            if (await FRX.confirm('解除安裝？', '應用程式將從此裝置移除。', '解除安裝')) {
              st.installed = st.installed.filter((x) => x !== id);
              FRX.save(); render(); FRX.renderHome(); FRX.renderDrawer();
            }
          } else {
            st.installed.push(id);
            if (!st.homePages[0].includes(id)) st.homePages[0].push(id);
            FRX.save(); render(); FRX.renderHome(); FRX.renderDrawer();
            FRX.toast('已安裝 ' + (FRX.getApp(id) || {}).name, 'download');
          }
        });
        body.querySelectorAll('[data-app]').forEach((r) => r.onclick = () => {
          const a = FRX.getApp(r.dataset.app);
          FRX.alert(a.name, `${a.category} · ${a.developer || 'FRX OS'}<br><br>版本 16.0 · 大小 12 MB<br><br>完整離線應用程式，所有資料儲存在您的裝置上。`);
        });
      }
      render();
    }
  });

  /* ================================ COMPASS ============================== */
  FRX.registerApp({
    id: 'compass', name: '指南針', icon: 'compass', bg: 'linear-gradient(135deg,#f97316,#9a3412)',
    category: '生活', categoryLabel: '工具', developer: 'FRX OS',
    component(root) {
      let heading = 0, sensor = false, demo = 0, raf = null;
      const { body } = U.shell(root, { title: '指南針', back: false });
      body.innerHTML = `<div class="compass-wrap"><div class="compass-deg" id="compass-deg">0°</div><div class="compass-dir" id="compass-dir">北</div>
        <div class="compass-rose" id="compass-rose">
          <svg viewBox="0 0 200 200">
            <circle cx="100" cy="100" r="94" fill="rgba(255,255,255,.03)" stroke="rgba(255,255,255,.1)" stroke-width="1.5"/>
            ${Array.from({ length: 72 }, (_, i) => { const a = i * 5 * Math.PI / 180; const long = i % 18 === 0; const med = i % 6 === 0; const r1 = 94, r2 = long ? 78 : med ? 84 : 89; return `<line x1="${100 + Math.sin(a) * r1}" y1="${100 - Math.cos(a) * r1}" x2="${100 + Math.sin(a) * r2}" y2="${100 - Math.cos(a) * r2}" stroke="rgba(255,255,255,${long ? .8 : .25})" stroke-width="${long ? 2.5 : 1}"/>`; }).join('')}
            <text x="100" y="36" text-anchor="middle" fill="#ff6b6b" font-size="16" font-weight="700">N</text>
            <text x="100" y="172" text-anchor="middle" fill="rgba(255,255,255,.7)" font-size="13">S</text>
            <text x="168" y="105" text-anchor="middle" fill="rgba(255,255,255,.7)" font-size="13">E</text>
            <text x="32" y="105" text-anchor="middle" fill="rgba(255,255,255,.7)" font-size="13">W</text>
            <g class="needle" style="transform-origin:100px 100px">
              <polygon points="100,24 110,100 100,116 90,100" fill="#ff6b6b"/>
              <polygon points="100,176 110,100 100,116 90,100" fill="rgba(255,255,255,.65)"/>
            </g>
            <circle cx="100" cy="100" r="5" fill="#fff"/>
          </svg>
        </div>
        <div class="compass-hint" id="compass-hint">${iconSvg('rotate')} 移動裝置以校準感應器</div></div>`;
      const dirs = ['北', '東北', '東', '東南', '南', '西南', '西', '西北'];
      function paint(h) {
        heading = ((h % 360) + 360) % 360;
        const deg = body.querySelector('#compass-deg'), dir = body.querySelector('#compass-dir'), rose = body.querySelector('#compass-rose .needle');
        if (deg) deg.textContent = Math.round(heading) + '°';
        if (dir) dir.textContent = dirs[Math.round(heading / 45) % 8];
        if (rose) rose.style.transform = `rotate(${-heading}deg)`;
      }
      function onOrient(e) {
        sensor = true;
        const h = e.webkitCompassHeading != null ? e.webkitCompassHeading : e.alpha != null ? 360 - e.alpha : null;
        if (h != null) paint(h);
        const hint = body.querySelector('#compass-hint');
        if (hint) hint.innerHTML = `${iconSvg('check')} 感應器已連線`;
      }
      window.addEventListener('deviceorientationabsolute', onOrient, true);
      window.addEventListener('deviceorientation', onOrient, true);
      const demoLoop = () => { if (!sensor) { demo += 0.25; paint(demo); } raf = requestAnimationFrame(demoLoop); };
      demoLoop();
      return () => {
        window.removeEventListener('deviceorientationabsolute', onOrient, true);
        window.removeEventListener('deviceorientation', onOrient, true);
        cancelAnimationFrame(raf);
      };
    }
  });

  /* ================================ CONVERTER ============================ */
  FRX.registerApp({
    id: 'converter', name: '單位換算', icon: 'convert', bg: 'linear-gradient(135deg,#06b6d4,#155e75)',
    category: '生產力', categoryLabel: '工具', developer: 'FRX OS',
    component(root) {
      const cats = {
        '長度': { units: { '公尺 m': 1, '公里 km': 1000, '公分 cm': 0.01, '英吋 in': 0.0254, '英尺 ft': 0.3048, '英里 mi': 1609.344 }, def: ['公尺 m', '英尺 ft'] },
        '重量': { units: { '公斤 kg': 1, '公克 g': 0.001, '磅 lb': 0.45359237, '盎司 oz': 0.0283495 }, def: ['公斤 kg', '磅 lb'] },
        '溫度': { special: 'temp', units: { '攝氏 °C': 1, '華氏 °F': 1, '克氏 K': 1 }, def: ['攝氏 °C', '華氏 °F'] },
        '資料量': { units: { 'GB': 1, 'MB': 0.001, 'KB': 0.000001, 'TB': 1000 }, def: ['GB', 'MB'] },
        '時間': { units: { '小時 h': 1, '分鐘 min': 1 / 60, '秒 s': 1 / 3600, '天 d': 24 }, def: ['小時 h', '分鐘 min'] },
        '貨幣': { units: { 'TWD 台幣': 1, 'USD 美元': 32.1, 'JPY 日圓': 0.21, 'EUR 歐元': 34.8 }, def: ['TWD 台幣', 'USD 美元'] }
      };
      let cat = '長度', fromUnit, toUnit;
      function render() {
        const c = cats[cat];
        if (!fromUnit || !c.units[fromUnit]) fromUnit = c.def[0];
        if (!toUnit || !c.units[toUnit]) toUnit = c.def[1];
        root.innerHTML = '';
        const { body } = U.shell(root, { title: '單位換算', back: false });
        body.innerHTML = `
          <div class="conv-cats">${Object.keys(cats).map((k) => `<button class="drawer-cat ${k === cat ? 'active' : ''}" data-cat="${k}">${k}</button>`).join('')}</div>
          <div class="conv-card">
            <label class="field"><span>從</span><input id="conv-from" type="number" value="1" inputmode="decimal" /><select id="conv-from-unit">${Object.keys(c.units).map((u) => `<option ${u === fromUnit ? 'selected' : ''}>${u}</option>`).join('')}</select></label>
            <button class="conv-swap" id="conv-swap">${iconSvg('convert')}</button>
            <label class="field"><span>到</span><input id="conv-to" type="number" readonly /><select id="conv-to-unit">${Object.keys(c.units).map((u) => `<option ${u === toUnit ? 'selected' : ''}>${u}</option>`).join('')}</select></label>
          </div>
          <div class="conv-note">${iconSvg('info')} 匯率為離線參考值，實際匯率請以銀行公告為準。</div>`;
        const from = body.querySelector('#conv-from'), to = body.querySelector('#conv-to');
        const calc = () => {
          const val = parseFloat(from.value) || 0;
          let out;
          if (c.special === 'temp') {
            const k = fromUnit.includes('°C') ? val + 273.15 : fromUnit.includes('°F') ? (val - 32) * 5 / 9 + 273.15 : val;
            out = toUnit.includes('°C') ? k - 273.15 : toUnit.includes('°F') ? (k - 273.15) * 9 / 5 + 32 : k;
          } else out = val * c.units[fromUnit] / c.units[toUnit];
          to.value = (Math.round(out * 1e6) / 1e6);
        };
        from.addEventListener('input', calc);
        body.querySelector('#conv-from-unit').onchange = (e) => { fromUnit = e.target.value; calc(); };
        body.querySelector('#conv-to-unit').onchange = (e) => { toUnit = e.target.value; calc(); };
        body.querySelector('#conv-swap').onclick = () => { const t = fromUnit; fromUnit = toUnit; toUnit = t; render(); };
        body.querySelectorAll('[data-cat]').forEach((b) => b.onclick = () => { cat = b.dataset.cat; fromUnit = null; toUnit = null; render(); });
        calc();
      }
      render();
    }
  });

  /* ================================ TERMINAL ============================= */
  FRX.registerApp({
    id: 'terminal', name: '終端機', icon: 'terminal', bg: 'linear-gradient(135deg,#0f172a,#020617)',
    category: '系統', categoryLabel: '系統', developer: 'FRX OS', coreApp: true,
    component(root) {
      const st = FRX.state;
      if (!st.terminalHistory) st.terminalHistory = [];
      if (!st.files['/home']) st.files['/home'] = { type: 'dir' };
      if (!st.files['/home/ryfn888']) st.files['/home/ryfn888'] = { type: 'dir' };
      let cwd = '/home/ryfn888';
      let hist = [];
      let histIdx = -1;
      root.innerHTML = `<header class="app-header"><button class="icon-btn" data-back>${iconSvg('back')}</button><div class="ah-main"><h2>終端機</h2><div class="sub">ryfn888@frx-one-ultra</div></div><button class="icon-btn" id="term-clear">${iconSvg('trash')}</button></header>
        <div class="term" id="term"><div class="term-out" id="term-out"></div><div class="term-inputline"><span class="term-prompt" id="term-prompt"></span><input id="term-input" autocomplete="off" autocapitalize="off" spellcheck="false" /></div></div>`;
      root.querySelector('[data-back]').onclick = () => FRX.closeApp();
      const out = root.querySelector('#term-out'), input = root.querySelector('#term-input'), prompt = root.querySelector('#term-prompt');
      root.querySelector('#term-clear').onclick = () => { out.innerHTML = ''; };

      function write(html, cls) {
        const d = document.createElement('div');
        d.className = 'term-line ' + (cls || '');
        d.innerHTML = html;
        out.appendChild(d);
        const term = root.querySelector('#term');
        term.scrollTop = term.scrollHeight;
      }
      function updatePrompt() { prompt.innerHTML = `<span class="p-user">ryfn888@frx-one-ultra</span><span class="p-path">:${FRX.esc(cwd)}$</span>`; }
      function resolve(p) {
        if (!p) return cwd;
        const base = p.startsWith('/') ? p : cwd + '/' + p;
        const parts = base.split('/').filter(Boolean);
        const stack = [];
        parts.forEach((x) => { if (x === '..') stack.pop(); else if (x !== '.') stack.push(x); });
        return '/' + stack.join('/');
      }
      function childrenOf(dir) {
        const prefix = dir === '/' ? '/' : dir + '/';
        const set = new Set();
        Object.keys(st.files).forEach((p) => {
          if (!p.startsWith(prefix)) return;
          const rest = p.slice(prefix.length);
          if (!rest) return;
          const first = rest.split('/')[0];
          const full = prefix + first;
          if (first) set.add(first + (st.files[full] && st.files[full].type === 'dir' ? '/' : ''));
        });
        return Array.from(set).sort();
      }
      const commands = {
        help() {
          write(`可用指令：<br>help · ls · cd · pwd · cat · echo · mkdir · touch · rm · date · uname · uptime · df · whoami<br>apps · open &lt;app&gt; · settings · battery · neofetch · lock · reboot · clear · history`, 'dim');
        },
        ls(args) {
          const p = args[0] ? resolve(args[0]) : cwd;
          if (!st.files[p]) { write(`ls: 無法存取 '${FRX.esc(p)}': 沒有此檔案或目錄`, 'err'); return; }
          if (st.files[p].type === 'file') { write(FRX.esc(p.split('/').pop())); return; }
          const kids = childrenOf(p);
          if (!kids.length) { write('', 'dim'); return; }
          write(kids.map((k) => k.endsWith('/') ? `<span class="d">${FRX.esc(k)}</span>` : `<span>${FRX.esc(k)}</span>`).join('  '));
        },
        cd(args) {
          const p = args[0] ? resolve(args[0]) : '/home/ryfn888';
          if (!st.files[p] && p !== '/home/ryfn888') { write(`cd: ${FRX.esc(p)}: 沒有此目錄`, 'err'); return; }
          if (st.files[p] && st.files[p].type !== 'dir') { write(`cd: ${FRX.esc(p)}: 不是目錄`, 'err'); return; }
          cwd = p;
          if (!st.files[p]) st.files[p] = { type: 'dir' };
          updatePrompt();
        },
        pwd() { write(FRX.esc(cwd)); },
        cat(args) {
          if (!args[0]) { write('cat: 缺少檔案名稱', 'err'); return; }
          const p = resolve(args[0]);
          const f = st.files[p];
          if (!f) { write(`cat: ${FRX.esc(p)}: 沒有此檔案`, 'err'); return; }
          if (f.type === 'dir') { write(`cat: ${FRX.esc(p)}: 是一個目錄`, 'err'); return; }
          write(FRX.esc(f.content || '').replace(/\n/g, '<br>'));
        },
        echo(args) {
          const redir = args.indexOf('>');
          if (redir >= 0) {
            const text = args.slice(0, redir).join(' ');
            const p = resolve(args[redir + 1] || '');
            st.files[p] = { type: 'file', content: text, mime: 'text/plain' };
            FRX.save();
            write(`已寫入 ${FRX.esc(p)}`, 'dim');
          } else write(FRX.esc(args.join(' ')));
        },
        mkdir(args) { if (!args[0]) return write('mkdir: 缺少名稱', 'err'); st.files[resolve(args[0])] = { type: 'dir' }; FRX.save(); },
        touch(args) { if (!args[0]) return write('touch: 缺少名稱', 'err'); const p = resolve(args[0]); if (!st.files[p]) st.files[p] = { type: 'file', content: '' }; FRX.save(); },
        rm(args) {
          if (!args[0]) return write('rm: 缺少名稱', 'err');
          const p = resolve(args[0]);
          if (!st.files[p]) return write(`rm: ${FRX.esc(p)}: 沒有此檔案`, 'err');
          delete st.files[p];
          Object.keys(st.files).forEach((k) => { if (k.startsWith(p + '/')) delete st.files[k]; });
          FRX.save();
        },
        date() { write(new Date().toString()); },
        uname() { write(args.includes('-a') ? 'Linux frx-one-ultra 6.12.18-FRX-GKI #1 SMP PREEMPT_DYNAMIC aarch64 GNU/Linux' : 'Linux'); },
        uptime() { write(`目前時間 ${FRX.fmtTime()}，已開機 ${Math.floor((Date.now() - (st.lastBootAt || Date.now())) / 60000)} 分鐘`); },
        df() { write('Filesystem     Size  Used Avail Use%<br>/dev/block/dm-52 512G  184G  328G  36% /data<br>tmpfs          8.0G  1.2G  6.8G  15% /dev'); },
        whoami() { write('ryfn888'); },
        battery() { write(`電池電量：${Math.round(FRX.battery.level)}%${FRX.battery.charging ? '（充電中）' : ''}`); },
        settings() { FRX.openApp('settings'); },
        apps() { write(FRX.appList().map((a) => `${FRX.esc(a.id).padEnd(14, ' ')} ${FRX.esc(a.name)}`).join('<br>')); },
        open(args) {
          const id = (args[0] || '').trim();
          const app = FRX.getApp(id);
          if (!app) { write(`open: 找不到應用程式 '${FRX.esc(id)}'`, 'err'); return; }
          write(`正在啟動 ${FRX.esc(app.name)}…`, 'dim');
          setTimeout(() => FRX.openApp(id), 250);
        },
        lock() { write('螢幕已鎖定', 'dim'); setTimeout(() => FRX.lockDevice(), 250); },
        reboot() { write('正在重新啟動…', 'dim'); setTimeout(() => FRX.boot.restart(), 400); },
        clear() { out.innerHTML = ''; },
        history() { write(hist.length ? hist.map((h, i) => `${String(i + 1).padStart(3, ' ')}  ${FRX.esc(h)}`).join('<br>') : '沒有歷史紀錄', 'dim'); },
        neofetch() {
          write(`<span class="nf">      ▄▄▄▄▄▄▄      </span>  <b>ryfn888@frx-one-ultra</b>
<span class="nf">    ▄█████████▄    </span>  --------------------
<span class="nf">   ███▀▀▀▀▀▀▀███   </span>  OS: FRX OS 16
<span class="nf">  ███  ▄▄▄▄▄  ███  </span>  Kernel: 6.12.18-FRX-GKI
<span class="nf">  ██  ███████  ██  </span>  Shell: frxsh 16.0
<span class="nf">  ██  ██   ██  ██  </span>  Device: FRX One Ultra
<span class="nf">  ██  ██   ██  ██  </span>  CEO: RYFN888
<span class="nf">   ███▄▄▄▄▄▄▄███   </span>  Web: frx-2026.vercel.app
<span class="nf">    ▀█████████▀    </span>  Apps: ${st.installed.length} installed
<span class="nf">      ▀▀▀▀▀▀▀      </span>`);
        }
      };
      function run(raw) {
        const cmdLine = raw.trim();
        write(`<span class="p-user">ryfn888@frx-one-ultra</span><span class="p-path">:${FRX.esc(cwd)}$</span> ${FRX.esc(cmdLine)}`, 'cmd');
        if (!cmdLine) return;
        hist.push(cmdLine); histIdx = hist.length;
        st.terminalHistory.unshift(cmdLine); st.terminalHistory = st.terminalHistory.slice(0, 100); FRX.save();
        const [cmd, ...args] = cmdLine.split(/\s+/);
        const fn = commands[cmd];
        if (fn) fn(args || []);
        else write(`frxsh: 找不到指令：${FRX.esc(cmd)}。輸入 'help' 查看可用指令。`, 'err');
      }
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { run(input.value); input.value = ''; }
        else if (e.key === 'ArrowUp') { e.preventDefault(); if (histIdx > 0) { histIdx--; input.value = hist[histIdx] || ''; } }
        else if (e.key === 'ArrowDown') { e.preventDefault(); if (histIdx < hist.length - 1) { histIdx++; input.value = hist[histIdx] || ''; } else { histIdx = hist.length; input.value = ''; } }
        else if (e.key === 'l' && e.ctrlKey) { e.preventDefault(); out.innerHTML = ''; }
      });
      root.querySelector('#term').addEventListener('click', () => input.focus());
      updatePrompt();
      write('FRX Shell 16.0 (frxsh) · 輸入 <b>help</b> 查看可用指令', 'dim');
      setTimeout(() => input.focus(), 150);
    }
  });

  /* ================================ FRX HUB ============================== */
  FRX.registerApp({
    id: 'frxhub', name: 'FRX Hub', icon: 'hub', bg: 'linear-gradient(135deg,#0ea5e9,#059669)',
    category: '系統', categoryLabel: 'FRX', developer: 'FRX', coreApp: true,
    component(root) {
      const { body } = U.shell(root, { title: 'FRX Hub', back: false });
      body.innerHTML = `
        <div class="hub-hero">
          <div class="hub-logo">${iconSvg('hub')}</div>
          <div class="hub-name">FRX OS</div>
          <div class="hub-tag">Enterprise Operating System · Android 16</div>
          <div class="hub-ceo">執行長 · RYFN888</div>
        </div>
        <div class="btn-row" style="justify-content:center;margin:16px 0">
          <button class="btn" id="hub-web">${iconSvg('browser')} 官方網站</button>
          <button class="btn ghost" id="hub-store">${iconSvg('store')} 應用程式</button>
        </div>
        <div class="card">
          <div class="hub-spec-row"><span>系統名稱</span><b>FRX OS 16</b></div>
          <div class="hub-spec-row"><span>核心版本</span><b>6.12.18-FRX-GKI</b></div>
          <div class="hub-spec-row"><span>基底</span><b>Android Open Source Project</b></div>
          <div class="hub-spec-row"><span>處理器</span><b>FRX Tensor-X2 Pro</b></div>
          <div class="hub-spec-row"><span>建置編號</span><b>FRX.20261209.300</b></div>
          <div class="hub-spec-row"><span>網站</span><b>frx-2026.vercel.app</b></div>
        </div>
        <div class="app-section-title">快速工具</div>
        <div class="grid-2">
          ${[['終端機', 'terminal'], ['設定', 'settings'], ['FRX Store', 'store'], ['相簿', 'gallery']].map(([n, id]) => `<button class="card hub-tool" data-open="${id}">${iconSvg((FRX.getApp(id) || {}).icon || 'grid')}<span>${n}</span></button>`).join('')}
        </div>
        <div class="hub-foot">© 2026 FRX · 以 Android 開源專案為基礎打造 · 離線優先</div>`;
      body.querySelector('#hub-web').onclick = () => FRX.openApp('browser', { url: 'https://frx-2026.vercel.app/' });
      body.querySelector('#hub-store').onclick = () => FRX.openApp('store');
      body.querySelectorAll('[data-open]').forEach((b) => b.onclick = () => FRX.openApp(b.dataset.open));
    }
  });
})();
