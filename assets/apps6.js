/* FRX OS · apps part 6: Mail, Maps, Tasks, Wallet, Health, Podcasts, FRX TV, Documents */
(function () {
  const FRX = window.FRX;
  const U = FRX.ui;

  /* ================================== MAIL =============================== */
  FRX.registerApp({
    id: 'mail', name: '電子郵件', icon: 'mail', bg: 'linear-gradient(135deg,#60a5fa,#1e40af)',
    category: '通訊', categoryLabel: '通訊', developer: 'FRX OS',
    component(root) {
      const st = FRX.state;
      if (!st.emails) st.emails = [];
      let open = null;
      function render() {
        root.innerHTML = '';
        if (open) {
          FRX._appBack = () => { open.read = true; render(); return true; };
          const e = open;
          const { body } = U.shell(root, {
            title: e.subject, sub: e.from, onBack: () => { e.read = true; FRX.save(); render(); },
            actions: [{ id: 'del', icon: 'trash', onClick: () => { st.emails = st.emails.filter((x) => x.id !== e.id); FRX.save(); open = null; render(); } }]
          });
          body.innerHTML = `<div class="mail-head"><div class="mail-from">${U.avatar(e.from, '#1e40af', 40)}<div><b>${FRX.esc(e.from)}</b><span>${new Date(e.time).toLocaleString('zh-TW', { hour12: false })}</span></div></div><div class="mail-subject">${FRX.esc(e.subject)}</div></div>
            <div class="mail-body">${FRX.esc(e.body).replace(/\n/g, '<br>')}</div>
            <div class="btn-row" style="margin-top:16px"><button class="btn ghost" id="mail-reply">${iconSvg('back')} 回覆</button><button class="btn ghost" id="mail-archive">${iconSvg('download')} 封存</button></div>`;
          body.querySelector('#mail-reply').onclick = () => compose(e.from);
          body.querySelector('#mail-archive').onclick = () => { st.emails = st.emails.filter((x) => x.id !== e.id); FRX.save(); open = null; render(); };
          return;
        }
        FRX._appBack = null;
        const { body } = U.shell(root, { title: '電子郵件', back: false, actions: [{ id: 'compose', icon: 'edit', onClick: () => compose('') }] });
        body.innerHTML = `<div class="mail-account"><span class="pulse-dot"></span> ryfn888@frx.dev · 已同步</div>
          <div class="list">${st.emails.length ? st.emails.map((e) => `<div class="row mail-row" data-e="${e.id}"><span class="row-ico">${U.avatar(e.from, '#1d4ed8', 36)}</span><span class="row-main"><span class="row-title ${e.read ? '' : 'unread'}">${FRX.esc(e.from)} · ${FRX.esc(e.subject)}</span><span class="row-sub">${FRX.esc(e.body.split('\n')[0])}</span></span><span class="row-end">${new Date(e.time).toLocaleDateString('zh-TW')}</span></div>`).join('') : U.empty('收件匣是空的', 'mail')}</div>`;
        body.querySelectorAll('[data-e]').forEach((r) => r.onclick = () => { open = st.emails.find((x) => x.id === r.dataset.e); render(); });
      }
      async function compose(to) {
        const v = await U.formDialog({ title: '撰寫郵件', fields: [{ name: 'to', label: '收件者', value: to || '', type: 'email' }, { name: 'subject', label: '主旨' }, { name: 'body', label: '內容', type: 'textarea' }], okText: '傳送' });
        if (!v) return;
        st.emails.unshift({ id: FRX.uid('e'), from: '我', subject: v.subject || '(無主旨)', body: v.body || '', time: Date.now(), read: true, sent: true });
        FRX.save(); FRX.toast('郵件已傳送', 'send'); render();
      }
      render();
    }
  });

  /* ================================== MAPS =============================== */
  FRX.registerApp({
    id: 'maps', name: '地圖', icon: 'maps', bg: 'linear-gradient(135deg,#34d399,#065f46)',
    category: '生活', categoryLabel: '導航', developer: 'FRX OS',
    component(root) {
      const places = [
        { name: '目前位置 · 竹北', x: 0, y: 0, kind: '您的位置' },
        { name: '新竹科學園區', x: 60, y: 70, kind: '科技園區' },
        { name: '台北 101', x: 180, y: -240, kind: '地標' },
        { name: '台中車站', x: -80, y: -360, kind: '車站' },
        { name: '高雄港', x: -140, y: -620, kind: '港口' },
        { name: '桃園機場', x: 120, y: -170, kind: '機場' }
      ];
      let cx = 0, cy = 0, zoom = 1, sel = places[0];
      const { body } = U.shell(root, { title: '地圖', back: false, actions: [{ id: 'loc', icon: 'location', onClick: () => { cx = 0; cy = 0; sel = places[0]; draw(); updateSheet(); } }] });
      body.classList.add('pad-0');
      body.innerHTML = `
        <div class="map-wrap">
          <canvas id="map-canvas"></canvas>
          <div class="map-search"><span>${iconSvg('search')}</span><input id="map-q" placeholder="搜尋地點" /></div>
          <div class="map-zoom"><button id="map-in">${iconSvg('plus')}</button><button id="map-out">${iconSvg('minus')}</button></div>
          <div class="map-north">${iconSvg('compass')}</div>
          <div class="map-offline">${iconSvg('download')} 離線地圖已下載</div>
          <div class="map-sheet" id="map-sheet"></div>
        </div>`;
      const canvas = body.querySelector('#map-canvas');
      const ctx = canvas.getContext('2d');
      const sheet = body.querySelector('#map-sheet');
      let w = 0, h = 0, dpr = Math.min(2, window.devicePixelRatio || 1);
      function resize() {
        const rect = canvas.parentElement.getBoundingClientRect();
        w = rect.width; h = rect.height;
        canvas.width = w * dpr; canvas.height = h * dpr;
        canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        draw();
      }
      const sx = (x) => (x - cx) * zoom + w / 2;
      const sy = (y) => (y - cy) * zoom + h / 2;
      function draw() {
        if (!w) return;
        ctx.fillStyle = '#0c1712'; ctx.fillRect(0, 0, w, h);
        // river
        ctx.strokeStyle = '#123c4a'; ctx.lineWidth = 34 * zoom; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(sx(-360), sy(-800)); ctx.bezierCurveTo(sx(-120), sy(-300), sx(80), sy(-100), sx(-60), sy(500)); ctx.stroke();
        // parks
        const parks = [[-120, -60, 160, 100], [90, 120, 120, 80], [-40, -260, 90, 70], [140, -320, 110, 90]];
        parks.forEach(([x, y, pw, ph]) => { ctx.fillStyle = 'rgba(34,120,74,.35)'; ctx.fillRect(sx(x), sy(y), pw * zoom, ph * zoom); });
        // roads
        for (let i = -8; i <= 8; i++) {
          const major = i % 3 === 0;
          ctx.strokeStyle = major ? 'rgba(160,190,175,.34)' : 'rgba(120,150,135,.16)';
          ctx.lineWidth = major ? 5 * zoom : 2 * zoom;
          ctx.beginPath(); ctx.moveTo(0, sy(i * 100)); ctx.lineTo(w, sy(i * 100)); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(sx(i * 100), 0); ctx.lineTo(sx(i * 100), h); ctx.stroke();
        }
        // diagonal highway
        ctx.strokeStyle = 'rgba(255,190,90,.5)'; ctx.lineWidth = 6 * zoom;
        ctx.beginPath(); ctx.moveTo(sx(-500), sy(300)); ctx.lineTo(sx(400), sy(-500)); ctx.stroke();
        // places
        places.forEach((p) => {
          const px = sx(p.x), py = sy(p.y);
          if (px < -50 || px > w + 50 || py < -50 || py > h + 50) return;
          const isSel = sel && p.name === sel.name;
          ctx.beginPath(); ctx.arc(px, py, isSel ? 9 : 6, 0, Math.PI * 2);
          ctx.fillStyle = isSel ? '#4fc3f7' : 'rgba(220,240,230,.85)'; ctx.fill();
          ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.lineWidth = 1.5; ctx.stroke();
          ctx.fillStyle = 'rgba(225,240,232,.9)'; ctx.font = '600 10px system-ui';
          ctx.fillText(p.name, px + 12, py + 3);
        });
        // center marker
        ctx.fillStyle = '#4fc3f7';
        ctx.beginPath(); ctx.arc(w / 2, h / 2, 7, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(79,195,247,.35)'; ctx.lineWidth = 12; ctx.stroke();
      }
      function updateSheet() {
        if (!sel) return;
        const lat = (24.8 - sel.y * 0.0009).toFixed(4), lng = (121.0 + sel.x * 0.0011).toFixed(4);
        sheet.innerHTML = `<div class="ms-grab"></div><div class="ms-title">${FRX.esc(sel.name)}</div><div class="ms-sub">${FRX.esc(sel.kind)} · ${lat}, ${lng}</div>
          <div class="ms-actions"><button class="btn" id="ms-go">${iconSvg('compass')} 導航</button><button class="btn ghost" id="ms-save">${iconSvg('star')} 儲存</button><button class="btn ghost" id="ms-share">${iconSvg('share')} 分享</button></div>`;
        sheet.querySelector('#ms-go').onclick = () => FRX.toast('已開始導航 · 預估 12 分鐘', 'compass');
        sheet.querySelector('#ms-save').onclick = () => FRX.toast('已儲存地點', 'star');
        sheet.querySelector('#ms-share').onclick = () => FRX.toast('已複製地點連結', 'share');
      }
      let drag = null;
      canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, cx, cy }; canvas.setPointerCapture(e.pointerId); });
      canvas.addEventListener('pointermove', (e) => {
        if (!drag) return;
        cx = drag.cx - (e.clientX - drag.x) / zoom;
        cy = drag.cy - (e.clientY - drag.y) / zoom;
        draw();
      });
      canvas.addEventListener('pointerup', () => { drag = null; });
      canvas.addEventListener('pointercancel', () => { drag = null; });
      body.querySelector('#map-in').onclick = () => { zoom = Math.min(3, zoom * 1.25); draw(); };
      body.querySelector('#map-out').onclick = () => { zoom = Math.max(0.45, zoom / 1.25); draw(); };
      const q = body.querySelector('#map-q');
      q.addEventListener('input', () => {
        const v = q.value.trim().toLowerCase();
        if (!v) return;
        const found = places.find((p) => p.name.toLowerCase().includes(v));
        if (found) { sel = found; cx = found.x; cy = found.y; draw(); updateSheet(); }
      });
      setTimeout(resize, 30);
      window.addEventListener('resize', resize);
      updateSheet();
      return () => window.removeEventListener('resize', resize);
    }
  });

  /* ================================= TASKS =============================== */
  FRX.registerApp({
    id: 'tasks', name: '待辦事項', icon: 'tasks', bg: 'linear-gradient(135deg,#a78bfa,#5b21b6)',
    category: '生產力', categoryLabel: '生產力', developer: 'FRX OS',
    component(root) {
      const st = FRX.state;
      if (!st.tasks) st.tasks = [];
      let filter = 'all';
      function render() {
        root.innerHTML = '';
        const { body } = U.shell(root, { title: '待辦事項', back: false });
        const list = st.tasks.filter((t) => filter === 'all' || (filter === 'done' ? t.done : !t.done));
        const done = st.tasks.filter((t) => t.done).length;
        const pct = st.tasks.length ? Math.round(done / st.tasks.length * 100) : 0;
        body.innerHTML = `
          <div class="tasks-head"><div class="tasks-ring" style="--p:${pct}"><span>${pct}%</span></div><div><b>${done} / ${st.tasks.length}</b><div class="muted tiny">已完成</div></div></div>
          <div class="tasks-add"><input id="task-input" placeholder="新增待辦事項…" /><button id="task-add">${iconSvg('plus')}</button></div>
          <div class="chip-row" style="display:flex;gap:6px;margin:10px 0">${[['all', '全部'], ['active', '進行中'], ['done', '已完成']].map(([k, l]) => `<button class="chip ${filter === k ? 'active' : ''}" data-f="${k}">${l}</button>`).join('')}</div>
          <div class="list">${list.length ? list.map((t) => `<div class="row task-row ${t.done ? 'done' : ''}"><button class="task-check ${t.done ? 'on' : ''}" data-t="${t.id}">${t.done ? iconSvg('check') : ''}</button><span class="row-main"><span class="row-title">${FRX.esc(t.text)}</span><span class="row-sub">${new Date(t.created).toLocaleDateString('zh-TW')}</span></span><button class="row-end" data-del="${t.id}">${iconSvg('trash')}</button></div>`).join('') : U.empty('沒有待辦事項', 'tasks')}</div>`;
        const input = body.querySelector('#task-input');
        const add = () => { const v = input.value.trim(); if (!v) return; st.tasks.unshift({ id: FRX.uid('tk'), text: v, done: false, created: Date.now() }); FRX.save(); render(); };
        body.querySelector('#task-add').onclick = add;
        input.addEventListener('keydown', (e) => { if (e.key === 'Enter') add(); });
        body.querySelectorAll('[data-t]').forEach((b) => b.onclick = () => { const t = st.tasks.find((x) => x.id === b.dataset.t); if (t) { t.done = !t.done; FRX.sound('tap'); FRX.save(); render(); } });
        body.querySelectorAll('[data-del]').forEach((b) => b.onclick = () => { st.tasks = st.tasks.filter((x) => x.id !== b.dataset.del); FRX.save(); render(); });
        body.querySelectorAll('[data-f]').forEach((b) => b.onclick = () => { filter = b.dataset.f; render(); });
      }
      render();
    }
  });

  /* ================================= WALLET ============================== */
  FRX.registerApp({
    id: 'wallet', name: '錢包', icon: 'wallet', bg: 'linear-gradient(135deg,#fbbf24,#b45309)',
    category: '生活', categoryLabel: '生活', developer: 'FRX OS',
    component(root) {
      const st = FRX.state;
      if (!st.wallet) st.wallet = [];
      if (!st.walletTx) st.walletTx = [
        { id: 'tx-1', name: 'FRX Store', amount: -120, time: Date.now() - 3600000 },
        { id: 'tx-2', name: '悠遊卡加值', amount: -500, time: Date.now() - 86400000 },
        { id: 'tx-3', name: '退款 · FRX', amount: 240, time: Date.now() - 172800000 }
      ];
      function render() {
        root.innerHTML = '';
        const { body } = U.shell(root, { title: '錢包', back: false, actions: [{ id: 'add', icon: 'plus', onClick: addCard }] });
        body.innerHTML = `
          <div class="wallet-cards">${st.wallet.map((c) => `<button class="wallet-card" data-w="${c.id}" style="background:${c.color}"><span class="wc-chip">${iconSvg('nfc')}</span><span class="wc-name">${FRX.esc(c.name)}</span><span class="wc-num">${FRX.esc(c.number)}</span><span class="wc-logo">FRX</span></button>`).join('')}</div>
          <div class="app-section-title">最近交易</div>
          <div class="list">${st.walletTx.map((t) => `<div class="row"><span class="row-ico" style="background:rgba(251,191,36,.14);color:#fbbf24">${iconSvg(t.amount < 0 ? 'download' : 'upload')}</span><span class="row-main"><span class="row-title">${FRX.esc(t.name)}</span><span class="row-sub">${new Date(t.time).toLocaleString('zh-TW', { hour12: false })}</span></span><span class="row-end" style="color:${t.amount < 0 ? '#ff9c9c' : '#3ddc84'};font-size:13px;font-weight:700">${t.amount > 0 ? '+' : ''}${t.amount}</span></div>`).join('')}</div>`;
        body.querySelectorAll('[data-w]').forEach((b) => b.onclick = () => {
          const c = st.wallet.find((x) => x.id === b.dataset.w);
          FRX.alert(c.name, `${c.number}<br><br>NFC 已啟用 · 預設付款卡片<br>此為離線模擬錢包，不會進行真實交易。`);
        });
      }
      async function addCard() {
        const v = await U.formDialog({ title: '新增卡片', fields: [{ name: 'name', label: '卡片名稱', value: '新卡片' }, { name: 'number', label: '卡號末四碼', value: '0000', inputmode: 'numeric' }] });
        if (!v) return;
        st.wallet.push({ id: FRX.uid('w'), name: v.name || '新卡片', number: '•••• ' + (v.number || '0000').slice(-4), color: 'linear-gradient(135deg,#334155,#0f172a)' });
        FRX.save(); render();
      }
      render();
    }
  });

  /* ================================= HEALTH ============================== */
  FRX.registerApp({
    id: 'health', name: '健康', icon: 'health', bg: 'linear-gradient(135deg,#fb7185,#9f1239)',
    category: '生活', categoryLabel: '健康', developer: 'FRX OS',
    component(root) {
      const st = FRX.state;
      if (!st.health) st.health = { steps: 0, stepsGoal: 8000, heart: 72, sleep: 6.5 };
      let measuring = false;
      function render() {
        root.innerHTML = '';
        const { body } = U.shell(root, { title: '健康', back: false, actions: [{ id: 'walk', icon: 'plus', onClick: () => { st.health.steps += 500; FRX.save(); render(); FRX.toast('+500 步', 'check'); } }] });
        const hs = st.health;
        const stepPct = Math.min(1, hs.steps / hs.stepsGoal);
        const week = [0.42, 0.71, 0.55, 0.88, 0.63, 0.95, stepPct];
        body.innerHTML = `
          <div class="health-rings">
            <div class="h-ring" style="--p:${stepPct * 360}deg;--c:#3ddc84"><div><b>${hs.steps.toLocaleString()}</b><span>步數</span></div></div>
            <div class="h-ring small" style="--p:${Math.min(1, hs.heart / 160) * 360}deg;--c:#fb7185"><div><b>${hs.heart}</b><span>bpm</span></div></div>
            <div class="h-ring small" style="--p:${Math.min(1, hs.sleep / 8) * 360}deg;--c:#a78bfa"><div><b>${hs.sleep}h</b><span>睡眠</span></div></div>
          </div>
          <div class="card" style="margin-top:14px">
            <div class="app-section-title" style="margin-top:0">本週活動</div>
            <div class="health-bars">${week.map((v, i) => `<div class="hb"><i style="height:${v * 100}%"></i><span>${['一', '二', '三', '四', '五', '六', '今'][i]}</span></div>`).join('')}</div>
          </div>
          <div class="grid-2" style="margin-top:10px">
            <button class="card health-mini" id="h-heart"><span>${iconSvg('heart')}</span><b>${measuring ? '量測中…' : '量測心率'}</b><small>點擊開始</small></button>
            <button class="card health-mini" id="h-sleep"><span>${iconSvg('clock')}</span><b>睡眠 ${hs.sleep} 小時</b><small>昨晚</small></button>
          </div>
          <div class="note-line">${iconSvg('info')} 健康資料為裝置本機模擬資料，不會上傳。</div>`;
        const hb = body.querySelector('#h-heart');
        hb.onclick = () => {
          if (measuring) return;
          measuring = true; hb.querySelector('b').textContent = '量測中…';
          let n = 0;
          const iv = setInterval(() => {
            n++; hb.querySelector('small').textContent = (60 + Math.floor(Math.random() * 40)) + ' bpm';
            if (n >= 5) { clearInterval(iv); measuring = false; st.health.heart = 68 + Math.floor(Math.random() * 16); FRX.save(); render(); FRX.sound('notify'); }
          }, 500);
        };
        body.querySelector('#h-sleep').onclick = () => FRX.alert('睡眠', `昨晚睡眠 ${hs.sleep} 小時<br>深層睡眠 1.8 小時 · 快速動眼 1.4 小時`);
      }
      render();
    }
  });

  /* ================================ PODCASTS ============================= */
  FRX.registerApp({
    id: 'podcasts', name: 'Podcasts', icon: 'podcast', bg: 'linear-gradient(135deg,#c084fc,#6b21a8)',
    category: '娛樂', categoryLabel: '娛樂', developer: 'FRX OS',
    component(root) {
      const st = FRX.state;
      if (!st.pods) st.pods = [];
      let playing = null, utter = null;
      function render() {
        root.innerHTML = '';
        const { body } = U.shell(root, { title: 'Podcasts', back: false });
        body.innerHTML = `<div class="app-section-title">精選節目</div>
          <div class="list">${st.pods.map((p) => `<div class="row" data-p="${p.id}"><span class="row-ico" style="background:hsl(${p.hue} 60% 30% / .6);color:hsl(${p.hue} 80% 72%)">${iconSvg('podcast')}</span><span class="row-main"><span class="row-title">${FRX.esc(p.title)}</span><span class="row-sub">${FRX.esc(p.show)} · ${p.minutes} 分鐘</span></span><span class="row-end">${playing === p.id ? iconSvg('pause') : iconSvg('play')}</span></div>`).join('')}</div>
          <div class="pod-player ${playing ? '' : 'hidden'}" id="pod-player"><div class="pod-art" id="pod-art">${iconSvg('podcast')}</div><div class="pod-info"><b id="pod-title"></b><span id="pod-sub"></span></div><button id="pod-stop">${iconSvg('stop')}</button></div>`;
        body.querySelectorAll('[data-p]').forEach((r) => r.onclick = () => toggle(st.pods.find((p) => p.id === r.dataset.p)));
        const stop = body.querySelector('#pod-stop');
        if (stop) stop.onclick = () => { stopPlay(); render(); };
        if (playing) {
          const p = st.pods.find((x) => x.id === playing);
          const pl = body.querySelector('#pod-player');
          if (p && pl) {
            pl.classList.remove('hidden');
            body.querySelector('#pod-title').textContent = p.title;
            body.querySelector('#pod-sub').textContent = p.show + ' · 播放中';
            body.querySelector('#pod-art').style.background = `hsl(${p.hue} 55% 26%)`;
          }
        }
      }
      function toggle(p) {
        if (!p) return;
        if (playing === p.id) { stopPlay(); render(); return; }
        stopPlay();
        playing = p.id;
        if (window.speechSynthesis) {
          utter = new SpeechSynthesisUtterance(`${p.title}。${p.show}。歡迎收聽本集節目。這是一個完全離線的 Podcast 示範，使用裝置內建的語音合成播放。`);
          utter.lang = 'zh-TW'; utter.rate = 0.95;
          utter.onend = () => { playing = null; render(); };
          speechSynthesis.speak(utter);
        }
        FRX.toast('正在播放 · ' + p.title, 'podcast');
        render();
      }
      function stopPlay() { playing = null; if (utter) { utter.onend = null; } if (window.speechSynthesis) speechSynthesis.cancel(); }
      render();
      return () => stopPlay();
    }
  });

  /* ================================== TV ================================= */
  FRX.registerApp({
    id: 'tv', name: 'FRX TV', icon: 'tv', bg: 'linear-gradient(135deg,#f43f5e,#7f1d1d)',
    category: '娛樂', categoryLabel: '娛樂', developer: 'FRX OS',
    component(root) {
      const st = FRX.state;
      if (!st.videos) st.videos = [];
      let cur = st.videos[0] || null, playing = false, raf = null, t = 0;
      let liked = false, subbed = false;
      function render() {
        root.innerHTML = '';
        const { body } = U.shell(root, { title: 'FRX TV', back: false });
        body.innerHTML = `
          <div class="tv-player">
            <canvas id="tv-canvas" width="640" height="360"></canvas>
            <div class="tv-overlay"><div class="tv-title" id="tv-title">${cur ? FRX.esc(cur.title) : '選擇影片'}</div><div class="tv-ch" id="tv-ch">${cur ? FRX.esc(cur.channel) + ' · ' + FRX.esc(cur.views) + ' 次觀看' : ''}</div></div>
            <button class="tv-playbtn" id="tv-play">${iconSvg(playing ? 'pause' : 'play')}</button>
            <div class="tv-progress"><i id="tv-progress"></i></div>
          </div>
          <div class="tv-actions"><button id="tv-like" class="${liked ? 'on' : ''}">${iconSvg('heart')} 喜歡</button><button id="tv-sub" class="${subbed ? 'on' : ''}">${iconSvg('plus')} 訂閱</button><button id="tv-share">${iconSvg('share')} 分享</button></div>
          <div class="app-section-title">推薦影片</div>
          <div class="list">${st.videos.map((v) => `<div class="row" data-v="${v.id}"><span class="row-ico" style="background:hsl(${v.hue} 55% 28%);color:hsl(${v.hue} 80% 72%)">${iconSvg('tv')}</span><span class="row-main"><span class="row-title">${FRX.esc(v.title)}</span><span class="row-sub">${FRX.esc(v.channel)} · ${FRX.esc(v.views)} 次</span></span><span class="row-end">${iconSvg('play')}</span></div>`).join('')}</div>`;
        const canvas = body.querySelector('#tv-canvas');
        const ctx = canvas.getContext('2d');
        function draw() {
          t += playing ? 0.02 : 0.004;
          const w = canvas.width, h = canvas.height;
          const hue = (t * 22 + (cur ? cur.hue : 200)) % 360;
          const g = ctx.createLinearGradient(0, 0, w, h);
          g.addColorStop(0, `hsl(${hue} 60% 22%)`); g.addColorStop(1, `hsl(${(hue + 80) % 360} 70% 8%)`);
          ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
          for (let i = 0; i < 5; i++) {
            ctx.beginPath();
            ctx.arc(w / 2 + Math.sin(t + i) * w * .3, h / 2 + Math.cos(t * .7 + i) * h * .28, 26 + i * 16 + Math.sin(t * 2 + i) * 10, 0, Math.PI * 2);
            ctx.fillStyle = `hsla(${(hue + i * 40) % 360},70%,55%,.14)`; ctx.fill();
          }
          ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(0, h - 46, w, 46);
          ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.font = '600 18px system-ui';
          ctx.fillText(cur ? cur.title : 'FRX TV', 20, h - 18);
          const pr = body.querySelector('#tv-progress');
          if (pr) pr.style.width = ((t * 4) % 100) + '%';
          raf = requestAnimationFrame(draw);
        }
        draw();
        body.querySelector('#tv-play').onclick = () => { playing = !playing; body.querySelector('#tv-play').innerHTML = iconSvg(playing ? 'pause' : 'play'); };
        body.querySelector('#tv-like').onclick = (e) => { liked = !liked; e.currentTarget.classList.toggle('on', liked); };
        body.querySelector('#tv-sub').onclick = (e) => { subbed = !subbed; e.currentTarget.classList.toggle('on', subbed); FRX.toast(subbed ? '已訂閱' : '已取消訂閱', 'check'); };
        body.querySelector('#tv-share').onclick = () => FRX.toast('已複製影片連結', 'share');
        body.querySelectorAll('[data-v]').forEach((r) => r.onclick = () => { cur = st.videos.find((v) => v.id === r.dataset.v); playing = false; cancelAnimationFrame(raf); render(); });
      }
      render();
      return () => cancelAnimationFrame(raf);
    }
  });

  /* =============================== DOCUMENTS ============================= */
  FRX.registerApp({
    id: 'documents', name: '文件', icon: 'file', bg: 'linear-gradient(135deg,#f472b6,#9d174d)',
    category: '生產力', categoryLabel: '生產力', developer: 'FRX OS',
    component(root) {
      const st = FRX.state;
      if (!st.docs) st.docs = [];
      let open = null;
      function render() {
        root.innerHTML = '';
        if (open) {
          const d = open;
          FRX._appBack = () => { open = null; render(); return true; };
          const { body } = U.shell(root, { title: d.title, onBack: () => { open = null; render(); }, actions: [{ id: 'del', icon: 'trash', onClick: async () => { if (await FRX.confirm('刪除文件？', '', '刪除')) { st.docs = st.docs.filter((x) => x.id !== d.id); FRX.save(); open = null; render(); } } }] });
          body.innerHTML = `<div class="doc-viewer">${FRX.esc(d.body).replace(/\n/g, '<br>')}</div>`;
          return;
        }
        FRX._appBack = null;
        const { body } = U.shell(root, { title: '文件', back: false, actions: [{ id: 'add', icon: 'plus', onClick: create }] });
        body.innerHTML = `<div class="list">${st.docs.length ? st.docs.map((d) => `<div class="row" data-d="${d.id}"><span class="row-ico" style="background:rgba(244,114,182,.16);color:#f9a8d4">${iconSvg('file')}</span><span class="row-main"><span class="row-title">${FRX.esc(d.title)}</span><span class="row-sub">${FRX.esc(d.size)} · FRX 文件</span></span><span class="row-end">${iconSvg('chevron-right')}</span></div>`).join('') : U.empty('沒有文件', 'file')}</div>`;
        body.querySelectorAll('[data-d]').forEach((r) => r.onclick = () => { open = st.docs.find((d) => d.id === r.dataset.d); render(); });
      }
      async function create() {
        const v = await U.formDialog({ title: '新增文件', fields: [{ name: 'title', label: '文件名稱', value: '未命名文件' }, { name: 'body', label: '內容', type: 'textarea' }], okText: '建立' });
        if (!v) return;
        st.docs.unshift({ id: FRX.uid('d'), title: v.title || '未命名文件', body: v.body || '', size: '0.1 MB' });
        FRX.save(); render();
      }
      render();
    }
  });
})();
