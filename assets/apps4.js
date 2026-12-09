/* FRX OS · apps part 4: Calculator, Clock, Calendar, Music, Recorder */
(function () {
  const FRX = window.FRX;
  const U = FRX.ui;

  /* =============================== CALCULATOR ============================ */
  FRX.registerApp({
    id: 'calculator', name: '計算機', icon: 'calculator', bg: 'linear-gradient(135deg,#14b8a6,#0f766e)',
    category: '生產力', categoryLabel: '工具', developer: 'FRX OS',
    component(root) {
      let expr = '';
      let result = '0';
      let scientific = false;
      const st = FRX.state;
      if (!st.calcHistory) st.calcHistory = [];
      const { body } = U.shell(root, { title: '計算機', back: false, actions: [{ id: 'hist', icon: 'history', onClick: () => showHistory() }, { id: 'sci', icon: 'convert', onClick: () => { scientific = !scientific; body.classList.toggle('sci-on', scientific); renderKeys(); } }] });
      body.classList.add('calc-body');
      body.innerHTML = `<div class="calc-display"><div class="calc-expr" id="calc-expr"></div><div class="calc-result" id="calc-result">0</div></div><div class="calc-pad" id="calc-pad"></div>`;
      const exprEl = body.querySelector('#calc-expr'), resEl = body.querySelector('#calc-result'), pad = body.querySelector('#calc-pad');

      function safeEval(raw) {
        let e = raw.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-');
        e = e.replace(/sin\(/g, 'Math.sin(').replace(/cos\(/g, 'Math.cos(').replace(/tan\(/g, 'Math.tan(')
          .replace(/ln\(/g, 'Math.log(').replace(/log\(/g, 'Math.log10(').replace(/√\(/g, 'Math.sqrt(')
          .replace(/π/g, 'Math.PI').replace(/\^/g, '**').replace(/%/g, '/100');
        if (/[a-zA-Z]/.test(e.replace(/Math\.(sin|cos|tan|log|log10|sqrt|PI|abs|pow)/g, ''))) throw new Error('bad');
        if (!e.trim()) throw new Error('empty');
        const v = Function('"use strict";return (' + e + ')')();
        if (typeof v !== 'number' || !isFinite(v)) throw new Error('bad');
        return v;
      }
      function refresh() {
        exprEl.textContent = expr;
        try { const v = safeEval(expr); result = String(Math.round(v * 1e10) / 1e10); }
        catch (e) { if (!expr) result = '0'; }
        resEl.textContent = result;
      }
      const keys = [
        ['AC', 'ac', 'fn'], ['( )', 'paren', 'fn'], ['%', 'op', 'fn'], ['÷', 'op', 'op'],
        ['7', 'num'], ['8', 'num'], ['9', 'num'], ['×', 'op', 'op'],
        ['4', 'num'], ['5', 'num'], ['6', 'num'], ['−', 'op', 'op'],
        ['1', 'num'], ['2', 'num'], ['3', 'num'], ['+', 'op', 'op'],
        ['+/−', 'neg', 'fn'], ['0', 'num'], ['.', 'num'], ['=', 'eq', 'eq']
      ];
      const sciKeys = [['sin', 'sin('], ['cos', 'cos('], ['tan', 'tan('], ['ln', 'ln('], ['log', 'log('], ['√', '√('], ['π', 'π'], ['x²', '^2'], ['^', '^'], ['(', '('], [')', ')']];
      function renderKeys() {
        pad.innerHTML = (scientific ? `<div class="calc-sci">${sciKeys.map(([l, v]) => `<button class="calc-key fn" data-sci="${v}">${l}</button>`).join('')}</div>` : '') +
          `<div class="calc-main">${keys.map(([l, v, cls]) => `<button class="calc-key ${cls || ''}" data-k="${v}" ${v === 'op' ? `data-op="${l}"` : ''} ${v === 'num' ? `data-num="${l}"` : ''} ${v === 'ac' || v === 'paren' || v === 'neg' ? `data-fn="${v}"` : ''} ${v === 'eq' ? 'data-eq' : ''}>${l}</button>`).join('')}</div>`;
        pad.querySelectorAll('[data-sci]').forEach((b) => b.onclick = () => { expr += b.dataset.sci; refresh(); });
        pad.querySelectorAll('[data-num]').forEach((b) => b.onclick = () => { expr += b.dataset.num; refresh(); });
        pad.querySelectorAll('[data-op]').forEach((b) => b.onclick = () => {
          const op = b.dataset.op;
          if (!expr && op !== '−') return;
          if (/[+\-×÷^]$/.test(expr)) expr = expr.slice(0, -1);
          expr += op; refresh();
        });
        pad.querySelectorAll('[data-fn]').forEach((b) => b.onclick = () => {
          const f = b.dataset.fn;
          if (f === 'ac') { expr = ''; result = '0'; }
          if (f === 'paren') {
            const open = (expr.match(/\(/g) || []).length, close = (expr.match(/\)/g) || []).length;
            expr += open > close ? ')' : '(';
          }
          if (f === 'neg') {
            if (/(\d+\.?\d*)$/.test(expr)) expr = expr.replace(/(\d+\.?\d*)$/, '(-$1)');
          }
          refresh();
        });
        pad.querySelector('[data-eq]').onclick = () => {
          try {
            const v = safeEval(expr);
            st.calcHistory.unshift({ expr, value: String(Math.round(v * 1e10) / 1e10), time: Date.now() });
            st.calcHistory = st.calcHistory.slice(0, 40);
            FRX.save();
            expr = String(Math.round(v * 1e10) / 1e10);
            refresh();
            FRX.sound('tap');
          } catch (e) { FRX.sound('error'); resEl.textContent = '錯誤'; }
        };
      }
      function showHistory() {
        root.innerHTML = '';
        FRX._appBack = () => { FRX.openApp('calculator'); return true; };
        const { body } = U.shell(root, { title: '計算紀錄', onBack: () => FRX.openApp('calculator'), actions: [{ id: 'clear', icon: 'trash', onClick: async () => { if (await FRX.confirm('清除計算紀錄？', '', '清除')) { st.calcHistory = []; FRX.save(); showHistory(); } } }] });
        body.innerHTML = st.calcHistory.length ? `<div class="list">${st.calcHistory.map((h) => `<div class="row"><span class="row-main"><span class="row-title">${FRX.esc(h.expr)} = <b>${FRX.esc(h.value)}</b></span><span class="row-sub">${new Date(h.time).toLocaleString('zh-TW', { hour12: false })}</span></span></div>`).join('')}</div>` : U.empty('沒有計算紀錄', 'calculator');
      }
      renderKeys(); refresh();
    }
  });

  /* ================================= CLOCK =============================== */
  FRX.registerApp({
    id: 'clock', name: '時鐘', icon: 'clock', bg: 'linear-gradient(135deg,#8b5cf6,#4c1d95)',
    category: '生產力', categoryLabel: '工具', developer: 'FRX OS',
    shortcuts: [{ label: '新增鬧鐘', icon: 'alarm', action: () => FRX.openApp('clock', { tab: 'alarms' }) }],
    component(root, params) {
      const st = FRX.state;
      let tab = (params && params.tab) || 'clock';
      let swRunning = false, swStart = 0, swElapsed = 0, swTimer = null, swLaps = [];
      let timerRemain = 0, timerTimer = null, timerRunning = false;
      const { body } = U.shell(root, { title: '時鐘', back: false, actions: [{ id: 'full', icon: 'plus', onClick: () => { if (tab === 'alarms') addAlarm(); else if (tab === 'clock') { tab = 'alarms'; render(); } else { render(); } } }] });
      body.innerHTML = `<div class="tabs" id="clock-tabs"></div><div id="clock-view" class="clock-view"></div>`;
      const tabsEl = body.querySelector('#clock-tabs'), view = body.querySelector('#clock-view');

      function render() {
        clearInterval(clockTimer);
        U.tabs(tabsEl, [{ id: 'clock', label: '時鐘' }, { id: 'alarms', label: '鬧鐘' }, { id: 'timer', label: '計時器' }, { id: 'stopwatch', label: '碼錶' }], tab, (t) => { tab = t; render(); });
        if (tab === 'clock') renderClock();
        else if (tab === 'alarms') renderAlarms();
        else if (tab === 'timer') renderTimer();
        else renderStopwatch();
      }

      function renderClock() {
        view.innerHTML = `
          <div class="clock-hero">
            <div class="analog-clock">${analogSvg()}</div>
            <div class="digital-clock" id="digital-clock">${FRX.fmtTime()}</div>
            <div class="clock-date">${FRX.fmtDate()}</div>
          </div>
          <div class="app-section-title">世界時鐘</div>
          <div class="list">${[['台北', 8, '台灣'], ['東京', 9, '日本'], ['倫敦', 0, '英國'], ['紐約', -5, '美國']].map(([city, , country]) => {
            const now = new Date();
            const parts = new Intl.DateTimeFormat('zh-TW', { timeZone: { '台北': 'Asia/Taipei', '東京': 'Asia/Tokyo', '倫敦': 'Europe/London', '紐約': 'America/New_York' }[city], hour: '2-digit', minute: '2-digit', hour12: false }).format(now);
            return `<div class="row"><span class="row-ico" style="background:rgba(139,92,246,.16);color:#b39ddb">${iconSvg('clock')}</span><span class="row-main"><span class="row-title">${city}</span><span class="row-sub">${country}</span></span><span class="row-end" style="font-size:17px;color:#fff;font-weight:300">${parts}</span></div>`;
          }).join('')}</div>`;
        clearInterval(clockTimer);
        clockTimer = setInterval(() => {
          const d = view.querySelector('#digital-clock');
          if (!d) return;
          d.textContent = FRX.fmtTime();
          const h = new Date().getHours() % 12, m = new Date().getMinutes(), s = new Date().getSeconds();
          const hEl = view.querySelector('.hand-hour'), mEl = view.querySelector('.hand-minute'), sEl = view.querySelector('.hand-second');
          if (hEl) hEl.style.transform = `rotate(${h * 30 + m * 0.5}deg)`;
          if (mEl) mEl.style.transform = `rotate(${m * 6}deg)`;
          if (sEl) sEl.style.transform = `rotate(${s * 6}deg)`;
        }, 1000);
      }
      let clockTimer = null;
      function analogSvg() {
        const ticks = Array.from({ length: 12 }, (_, i) => {
          const a = i * 30 * Math.PI / 180;
          const x1 = 100 + Math.sin(a) * 84, y1 = 100 - Math.cos(a) * 84;
          const x2 = 100 + Math.sin(a) * 91, y2 = 100 - Math.cos(a) * 91;
          return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="rgba(255,255,255,${i % 3 === 0 ? .8 : .3})" stroke-width="${i % 3 === 0 ? 3 : 1.5}" stroke-linecap="round"/>`;
        }).join('');
        const d = new Date();
        return `<svg viewBox="0 0 200 200">
          <circle cx="100" cy="100" r="96" fill="rgba(255,255,255,.03)" stroke="rgba(255,255,255,.12)" stroke-width="1.5"/>
          ${ticks}
          <line class="hand-hour" x1="100" y1="100" x2="100" y2="52" stroke="#fff" stroke-width="6" stroke-linecap="round" style="transform-origin:100px 100px;transform:rotate(${(d.getHours() % 12) * 30 + d.getMinutes() * .5}deg)"/>
          <line class="hand-minute" x1="100" y1="100" x2="100" y2="34" stroke="#fff" stroke-width="4" stroke-linecap="round" style="transform-origin:100px 100px;transform:rotate(${d.getMinutes() * 6}deg)"/>
          <line class="hand-second" x1="100" y1="112" x2="100" y2="28" stroke="#4fc3f7" stroke-width="1.6" stroke-linecap="round" style="transform-origin:100px 100px;transform:rotate(${d.getSeconds() * 6}deg)"/>
          <circle cx="100" cy="100" r="5" fill="#4fc3f7"/>
        </svg>`;
      }

      function renderAlarms() {
        view.innerHTML = `<div class="list">${st.alarms.map((a) => `<div class="row"><span class="row-ico" style="background:rgba(139,92,246,.16);color:#b39ddb">${iconSvg('alarm')}</span><span class="row-main"><span class="row-title" style="font-size:22px;font-weight:300">${FRX.pad(a.hour)}:${FRX.pad(a.minute)}</span><span class="row-sub">${FRX.esc(a.label || '鬧鐘')}</span></span><span class="row-end"></span></div>`).join('') || U.empty('沒有鬧鐘', 'alarm')}</div>
          <button class="btn" id="alarm-add" style="margin-top:12px">${iconSvg('plus')} 新增鬧鐘</button>`;
        view.querySelectorAll('.row').forEach((r, i) => {
          const a = st.alarms[i];
          const sw = U.switchEl(a.enabled, (v) => { a.enabled = v; FRX.save(); FRX.renderStatusBar(); });
          const del = FRX.el('button', { class: 'icon-btn' }, iconSvg('trash'));
          del.onclick = () => { st.alarms.splice(i, 1); FRX.save(); render(); };
          r.querySelector('.row-end').append(sw, del);
        });
        view.querySelector('#alarm-add').onclick = addAlarm;
      }
      async function addAlarm() {
        const v = await U.formDialog({ title: '新增鬧鐘', fields: [{ name: 'time', label: '時間（HH:MM）', value: FRX.fmtTime(), placeholder: '08:00' }, { name: 'label', label: '標籤', value: '鬧鐘' }], okText: '新增' });
        if (!v) return;
        const m = /^(\d{1,2}):(\d{2})$/.exec(v.time.trim());
        if (!m) { FRX.toast('時間格式錯誤', 'warning'); return; }
        st.alarms.push({ id: FRX.uid('a'), hour: Math.min(23, +m[1]), minute: Math.min(59, +m[2]), label: v.label || '鬧鐘', enabled: true });
        FRX.save(); tab = 'alarms'; render();
      }

      function renderStopwatch() {
        view.innerHTML = `<div class="sw-display" id="sw-display">00:00.00</div>
          <div class="sw-btns"><button class="sw-btn ghost" id="sw-reset">重設</button><button class="sw-btn main" id="sw-start">開始</button><button class="sw-btn ghost" id="sw-lap">計次</button></div>
          <div class="list" id="sw-laps">${swLaps.map((l, i) => `<div class="row"><span class="row-main"><span class="row-title">第 ${swLaps.length - i} 圈</span></span><span class="row-end mono">${l}</span></div>`).join('')}</div>`;
        const disp = view.querySelector('#sw-display'), btn = view.querySelector('#sw-start');
        const fmt = (ms) => `${String(Math.floor(ms / 60000)).padStart(2, '0')}:${String(Math.floor(ms % 60000 / 1000)).padStart(2, '0')}.${String(Math.floor(ms % 1000 / 10)).padStart(2, '0')}`;
        const paint = () => { const ms = swElapsed + (swRunning ? performance.now() - swStart : 0); if (disp) disp.textContent = fmt(ms); };
        paint();
        if (swRunning) swTimer = setInterval(paint, 30);
        btn.textContent = swRunning ? '暫停' : '開始';
        btn.classList.toggle('pause', swRunning);
        btn.onclick = () => {
          if (swRunning) { swElapsed += performance.now() - swStart; swRunning = false; clearInterval(swTimer); }
          else { swRunning = true; swStart = performance.now(); swTimer = setInterval(paint, 30); }
          btn.textContent = swRunning ? '暫停' : '開始';
          btn.classList.toggle('pause', swRunning);
        };
        view.querySelector('#sw-reset').onclick = () => { swRunning = false; swElapsed = 0; swLaps = []; clearInterval(swTimer); render(); };
        view.querySelector('#sw-lap').onclick = () => { if (!swRunning) return; const ms = swElapsed + performance.now() - swStart; swLaps.unshift(fmt(ms)); render(); };
      }

      function renderTimer() {
        const mm = String(Math.floor(timerRemain / 60)).padStart(2, '0'), ss = String(timerRemain % 60).padStart(2, '0');
        view.innerHTML = `<div class="timer-display" id="timer-display">${timerRemain ? mm + ':' + ss : '01:00'}</div>
          <div class="timer-presets">${[1, 3, 5, 10, 25].map((m) => `<button class="chip" data-min="${m}">${m} 分鐘</button>`).join('')}</div>
          <div class="sw-btns"><button class="sw-btn ghost" id="timer-reset">重設</button><button class="sw-btn main" id="timer-toggle">${timerRunning ? '暫停' : '開始'}</button></div>`;
        const disp = view.querySelector('#timer-display');
        const toggle = () => {
          if (timerRunning) { timerRunning = false; clearInterval(timerTimer); }
          else {
            if (!timerRemain) timerRemain = 60;
            timerRunning = true;
            timerTimer = setInterval(() => {
              timerRemain--;
              const mm2 = String(Math.floor(timerRemain / 60)).padStart(2, '0'), ss2 = String(timerRemain % 60).padStart(2, '0');
              if (disp) disp.textContent = mm2 + ':' + ss2;
              if (timerRemain <= 0) {
                clearInterval(timerTimer); timerRunning = false;
                FRX.notify('clock', '計時器結束', '設定的時間已到');
                FRX.sound('ring');
                render();
              }
            }, 1000);
          }
          render();
        };
        view.querySelector('#timer-toggle').onclick = toggle;
        view.querySelector('#timer-reset').onclick = () => { clearInterval(timerTimer); timerRunning = false; timerRemain = 0; render(); };
        view.querySelectorAll('[data-min]').forEach((b) => b.onclick = () => { timerRemain = +b.dataset.min * 60; render(); });
      }
      render();
      return () => { clearInterval(clockTimer); clearInterval(swTimer); clearInterval(timerTimer); };
    }
  });

  /* ================================ CALENDAR ============================= */
  FRX.registerApp({
    id: 'calendar', name: '日曆', icon: 'calendar', bg: 'linear-gradient(135deg,#3b82f6,#1e40af)',
    category: '生產力', categoryLabel: '生產力', developer: 'FRX OS',
    component(root) {
      const st = FRX.state;
      if (!st.events) st.events = [];
      const today = new Date();
      let viewYear = today.getFullYear(), viewMonth = today.getMonth(), selected = today.getDate();
      const months = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'];
      function render() {
        root.innerHTML = '';
        const { body } = U.shell(root, {
          title: '日曆', back: false,
          actions: [{ id: 'today', icon: 'clock', onClick: () => { const n = new Date(); viewYear = n.getFullYear(); viewMonth = n.getMonth(); selected = n.getDate(); render(); } }, { id: 'add', icon: 'plus', onClick: addEvent }]
        });
        const first = new Date(viewYear, viewMonth, 1);
        const days = new Date(viewYear, viewMonth + 1, 0).getDate();
        const startDow = first.getDay();
        const cells = [];
        for (let i = 0; i < startDow; i++) cells.push(null);
        for (let d = 1; d <= days; d++) cells.push(d);
        const dayEvents = st.events.filter((e) => { const dt = new Date(e.date); return dt.getFullYear() === viewYear && dt.getMonth() === viewMonth && dt.getDate() === selected; });
        body.innerHTML = `
          <div class="cal-head"><button class="icon-btn" id="cal-prev">${iconSvg('chevron-left')}</button><span>${viewYear} 年 ${months[viewMonth]}</span><button class="icon-btn" id="cal-next">${iconSvg('chevron-right')}</button></div>
          <div class="cal-dow">${['日', '一', '二', '三', '四', '五', '六'].map((d) => `<span>${d}</span>`).join('')}</div>
          <div class="cal-grid">${cells.map((d) => {
            if (!d) return '<span class="cal-cell empty"></span>';
            const isToday = viewYear === today.getFullYear() && viewMonth === today.getMonth() && d === today.getDate();
            const has = st.events.some((e) => { const dt = new Date(e.date); return dt.getFullYear() === viewYear && dt.getMonth() === viewMonth && dt.getDate() === d; });
            return `<button class="cal-cell ${d === selected ? 'sel' : ''} ${isToday ? 'today' : ''}" data-day="${d}">${d}${has ? '<i></i>' : ''}</button>`;
          }).join('')}</div>
          <div class="app-section-title">${viewMonth + 1} 月 ${selected} 日的行程</div>
          <div class="list">${dayEvents.length ? dayEvents.map((e) => `<div class="row"><span class="row-ico" style="background:rgba(59,130,246,.18);color:#7cb3ff">${iconSvg('calendar')}</span><span class="row-main"><span class="row-title">${FRX.esc(e.title)}</span><span class="row-sub">${FRX.esc(e.time || '全天')}</span></span><button class="row-end" data-del="${e.id}">${iconSvg('trash')}</button></div>`).join('') : U.empty('沒有行程', 'calendar')}</div>
          <button class="btn" id="cal-add" style="margin-top:12px">${iconSvg('plus')} 新增行程</button>`;
        body.querySelector('#cal-prev').onclick = () => { viewMonth--; if (viewMonth < 0) { viewMonth = 11; viewYear--; } render(); };
        body.querySelector('#cal-next').onclick = () => { viewMonth++; if (viewMonth > 11) { viewMonth = 0; viewYear++; } render(); };
        body.querySelectorAll('[data-day]').forEach((b) => b.onclick = () => { selected = +b.dataset.day; render(); });
        body.querySelectorAll('[data-del]').forEach((b) => b.onclick = () => { st.events = st.events.filter((e) => e.id !== b.dataset.del); FRX.save(); render(); });
        body.querySelector('#cal-add').onclick = addEvent;
      }
      async function addEvent() {
        const dstr = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(selected).padStart(2, '0')}`;
        const v = await U.formDialog({ title: '新增行程', fields: [{ name: 'title', label: '標題', placeholder: '例如：FRX 發表會' }, { name: 'date', label: '日期', value: dstr, type: 'date' }, { name: 'time', label: '時間', value: '10:00', type: 'time' }], okText: '新增' });
        if (!v || !v.title.trim()) return;
        st.events.push({ id: FRX.uid('ev'), title: v.title.trim(), date: v.date || dstr, time: v.time || '' });
        FRX.save(); render();
      }
      render();
    }
  });

  /* ================================= MUSIC =============================== */
  FRX.MUSIC_TRACKS = [
    { title: 'Quantum Horizon', artist: 'FRX Sound Lab', hue: 200, bpm: 92, notes: [57, 60, 64, 67, 64, 60, 55, 59, 62, 55, 59, 62, 64, 67, 71, 67] },
    { title: 'Aurora Drift', artist: 'FRX Sound Lab', hue: 160, bpm: 84, notes: [53, 57, 60, 64, 60, 57, 52, 55, 59, 62, 59, 55, 57, 60, 64, 69] },
    { title: 'Nebula Pulse', artist: 'FRX Sound Lab', hue: 280, bpm: 104, notes: [50, 53, 57, 60, 62, 60, 57, 53, 48, 52, 55, 59, 60, 55, 59, 64] },
    { title: 'Emerald Core', artist: 'FRX Sound Lab', hue: 140, bpm: 76, notes: [55, 59, 62, 67, 62, 59, 54, 57, 60, 64, 60, 57, 55, 59, 62, 55] },
    { title: 'Deep Space Signal', artist: 'FRX Sound Lab', hue: 220, bpm: 66, notes: [45, 52, 57, 64, 57, 52, 43, 50, 55, 62, 55, 50, 45, 52, 57, 60] }
  ];
  const MusicEngine = {
    timer: null, step: 0, playing: false, track: 0,
    play(i) {
      this.stop();
      this.track = i;
      FRX.state.music.track = i; FRX.state.music.playing = true;
      this.playing = true;
      const t = FRX.MUSIC_TRACKS[i % FRX.MUSIC_TRACKS.length];
      const interval = 60000 / t.bpm / 2;
      this.step = 0;
      this.timer = setInterval(() => {
        const notes = t.notes;
        const n = notes[this.step % notes.length];
        const freq = 440 * Math.pow(2, (n - 69) / 12);
        if (FRX.playTone) FRX.playTone(freq, 0.24, 'triangle', 0.06);
        if (this.step % 2 === 0 && FRX.playTone) FRX.playTone(freq / 2, 0.18, 'sine', 0.04);
        this.step++;
        document.querySelectorAll('.music-bar').forEach((b, bi) => { b.style.height = (20 + Math.abs(Math.sin((this.step + bi * 2) * 0.5)) * 70) + '%'; });
      }, interval);
      FRX.renderLock(); FRX.save();
    },
    stop() {
      clearInterval(this.timer); this.timer = null; this.playing = false;
      FRX.state.music.playing = false;
    }
  };
  FRX.musicEngine = MusicEngine;
  FRX.toggleMusic = function () {
    const st = FRX.state;
    if (st.music.playing) { MusicEngine.stop(); FRX.toast('已暫停', 'pause'); }
    else { MusicEngine.play(st.music.track || 0); FRX.toast('正在播放', 'play'); }
    FRX.renderLock(); FRX.save();
  };

  FRX.registerApp({
    id: 'music', name: '音樂', icon: 'music', bg: 'linear-gradient(135deg,#f43f5e,#881337)',
    category: '影音', categoryLabel: '音樂', developer: 'FRX OS',
    component(root) {
      const st = FRX.state;
      let idx = st.music.track || 0;
      function render() {
        root.innerHTML = '';
        const t = FRX.MUSIC_TRACKS[idx];
        const { body } = U.shell(root, { title: '音樂', back: false, actions: [{ id: 'stop', icon: 'stop', onClick: () => { MusicEngine.stop(); render(); } }] });
        body.innerHTML = `
          <div class="music-hero">
            <div class="music-art" style="--h:${t.hue}"><div class="music-vinyl">${iconSvg('music')}</div></div>
            <div class="music-title">${FRX.esc(t.title)}</div>
            <div class="music-artist">${FRX.esc(t.artist)} · FRX Sound Lab</div>
            <div class="music-eq">${Array.from({ length: 14 }, () => '<span class="music-bar"></span>').join('')}</div>
            <div class="music-progress"><span style="width:${st.music.playing ? '38%' : '0%'}"></span></div>
            <div class="music-controls">
              <button id="m-prev">${iconSvg('prev')}</button>
              <button id="m-toggle" class="m-main">${iconSvg(st.music.playing ? 'pause' : 'play')}</button>
              <button id="m-next">${iconSvg('next')}</button>
            </div>
          </div>
          <div class="app-section-title">播放清單</div>
          <div class="list">${FRX.MUSIC_TRACKS.map((tr, i) => `<div class="row" data-track="${i}"><span class="row-ico" style="background:hsl(${tr.hue} 60% 30% / .5);color:hsl(${tr.hue} 80% 70%)">${iconSvg('music')}</span><span class="row-main"><span class="row-title">${FRX.esc(tr.title)}</span><span class="row-sub">${FRX.esc(tr.artist)} · ${Math.floor(2 + i)}:${String(20 + i * 7).padStart(2, '0')}</span></span><span class="row-end">${i === idx ? (st.music.playing ? iconSvg('pause') : iconSvg('play')) : ''}</span></div>`).join('')}</div>`;
        body.querySelector('#m-prev').onclick = () => { idx = (idx - 1 + FRX.MUSIC_TRACKS.length) % FRX.MUSIC_TRACKS.length; if (st.music.playing) MusicEngine.play(idx); render(); };
        body.querySelector('#m-next').onclick = () => { idx = (idx + 1) % FRX.MUSIC_TRACKS.length; if (st.music.playing) MusicEngine.play(idx); render(); };
        body.querySelector('#m-toggle').onclick = () => { if (st.music.playing) MusicEngine.stop(); else MusicEngine.play(idx); render(); };
        body.querySelectorAll('[data-track]').forEach((r) => r.onclick = () => { idx = +r.dataset.track; MusicEngine.play(idx); render(); });
      }
      render();
    }
  });

  /* ================================ RECORDER ============================= */
  FRX.registerApp({
    id: 'recorder', name: '錄音機', icon: 'mic', bg: 'linear-gradient(135deg,#ef4444,#7f1d1d)',
    category: '影音', categoryLabel: '錄音', developer: 'FRX OS',
    component(root) {
      const st = FRX.state;
      if (!st.recordings) st.recordings = [];
      let mediaRecorder = null, chunks = [], stream = null, recTimer = null, secs = 0, analyser = null, raf = null, playingUrl = null;
      const { body } = U.shell(root, { title: '錄音機', back: false });
      body.innerHTML = `
        <div class="rec-hero">
          <canvas id="rec-wave" width="600" height="160"></canvas>
          <div class="rec-time" id="rec-time">00:00</div>
          <button id="rec-btn" class="rec-btn"><span></span></button>
          <div class="rec-hint" id="rec-hint">點擊開始錄音</div>
        </div>
        <div class="app-section-title">錄音檔案</div>
        <div class="list" id="rec-list"></div>`;
      const canvas = body.querySelector('#rec-wave'), ctx = canvas.getContext('2d');
      const btn = body.querySelector('#rec-btn'), timeEl = body.querySelector('#rec-time'), hint = body.querySelector('#rec-hint');
      let recording = false;
      function drawWave(level) {
        const w = canvas.width, h = canvas.height;
        ctx.clearRect(0, 0, w, h);
        ctx.strokeStyle = recording ? '#ff6b6b' : 'rgba(255,255,255,.25)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (let x = 0; x < w; x += 6) {
          const amp = (recording ? (level || Math.random() * .5) : .08) * h * .42;
          const y = h / 2 + Math.sin(x * .05 + performance.now() * .004) * amp * (0.4 + Math.random() * .6);
          x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      function loopWave() {
        let level = .3;
        if (analyser) {
          const arr = new Uint8Array(analyser.frequencyBinCount);
          analyser.getByteTimeDomainData(arr);
          let sum = 0;
          for (let i = 0; i < arr.length; i++) { const v = (arr[i] - 128) / 128; sum += v * v; }
          level = Math.sqrt(sum / arr.length);
        }
        drawWave(level);
        raf = requestAnimationFrame(loopWave);
      }
      async function start() {
        const allowed = await FRX.requestPermission('microphone');
        if (!allowed) { FRX.toast('麥克風權限已拒絕', 'mic'); hint.textContent = '麥克風權限已拒絕'; return; }
        try {
          stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          const AC = window.AudioContext || window.webkitAudioContext;
          const actx = new AC();
          const src = actx.createMediaStreamSource(stream);
          analyser = actx.createAnalyser(); analyser.fftSize = 512; src.connect(analyser);
          mediaRecorder = new MediaRecorder(stream);
          chunks = [];
          mediaRecorder.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
          mediaRecorder.onstop = async () => {
            const blob = new Blob(chunks, { type: mediaRecorder.mimeType || 'audio/webm' });
            const id = FRX.uid('rec');
            st.recordings.unshift({ id, name: '錄音 ' + new Date().toLocaleString('zh-TW', { hour12: false }), secs, date: Date.now() });
            await FRX.mediaPut(id, blob);
            FRX.save(); renderList();
          };
          mediaRecorder.start();
          recording = true; secs = 0;
          btn.classList.add('recording');
          hint.textContent = '錄音中… 再次點擊停止';
          recTimer = setInterval(() => { secs++; timeEl.textContent = String(Math.floor(secs / 60)).padStart(2, '0') + ':' + String(secs % 60).padStart(2, '0'); }, 1000);
          loopWave();
        } catch (err) {
          FRX.toast('需要麥克風權限', 'mic');
          hint.textContent = '無法取得麥克風';
        }
      }
      function stop() {
        recording = false;
        if (mediaRecorder && mediaRecorder.state !== 'inactive') mediaRecorder.stop();
        if (stream) stream.getTracks().forEach((t) => t.stop());
        stream = null; analyser = null;
        clearInterval(recTimer); cancelAnimationFrame(raf);
        btn.classList.remove('recording');
        hint.textContent = '點擊開始錄音';
        drawWave(0.1);
      }
      btn.onclick = () => { recording ? stop() : start(); FRX.sound('tap'); };
      async function renderList() {
        const host = body.querySelector('#rec-list');
        host.innerHTML = st.recordings.length ? st.recordings.map((r) => `<div class="row" data-r="${r.id}"><span class="row-ico" style="background:rgba(239,68,68,.16);color:#ff8a8a">${iconSvg('mic')}</span><span class="row-main"><span class="row-title">${FRX.esc(r.name)}</span><span class="row-sub">${String(Math.floor(r.secs / 60)).padStart(2, '0')}:${String(r.secs % 60).padStart(2, '0')} · ${new Date(r.date).toLocaleDateString('zh-TW')}</span></span><button class="row-end" data-play>${iconSvg('play')}</button><button class="row-end" data-del>${iconSvg('trash')}</button></div>`).join('') : U.empty('沒有錄音', 'mic');
        host.querySelectorAll('[data-del]').forEach((b) => b.onclick = async (e) => {
          e.stopPropagation();
          const id = b.closest('[data-r]').dataset.r;
          st.recordings = st.recordings.filter((x) => x.id !== id);
          await FRX.mediaDelete(id);
          FRX.save(); renderList();
        });
        host.querySelectorAll('[data-play]').forEach((b) => b.onclick = async (e) => {
          e.stopPropagation();
          const id = b.closest('[data-r]').dataset.r;
          const blob = await FRX.mediaGet(id);
          if (!(blob instanceof Blob)) { FRX.toast('找不到音訊', 'warning'); return; }
          if (playingUrl) URL.revokeObjectURL(playingUrl);
          playingUrl = URL.createObjectURL(blob);
          const audio = new Audio(playingUrl);
          audio.play().catch(() => {});
          b.innerHTML = iconSvg('pause');
          audio.onended = () => { b.innerHTML = iconSvg('play'); };
        });
      }
      drawWave(.1); renderList();
      return () => {
        if (recording) stop();
        clearInterval(recTimer); cancelAnimationFrame(raf);
        if (stream) stream.getTracks().forEach((t) => t.stop());
        if (playingUrl) URL.revokeObjectURL(playingUrl);
      };
    }
  });
})();
