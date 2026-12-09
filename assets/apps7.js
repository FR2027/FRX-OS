/* FRX OS · apps part 7: Translate, FM Radio, Sketch */
(function () {
  const FRX = window.FRX;
  const U = FRX.ui;

  /* ================================ TRANSLATE ============================ */
  FRX.registerApp({
    id: 'translate', name: '翻譯', icon: 'browser', bg: 'linear-gradient(135deg,#2dd4bf,#0f766e)',
    category: '生產力', categoryLabel: '工具', developer: 'FRX OS',
    component(root) {
      const LANGS = { 'zh': '中文（繁體）', 'en': 'English', 'ja': '日本語' };
      const DICT = [
        ['你好', 'Hello', 'こんにちは'],
        ['謝謝', 'Thank you', 'ありがとう'],
        ['早安', 'Good morning', 'おはようございます'],
        ['晚安', 'Good night', 'おやすみなさい'],
        ['對不起', 'Sorry', 'すみません'],
        ['沒問題', 'No problem', '問題ありません'],
        ['多少錢？', 'How much is it?', 'いくらですか？'],
        ['洗手間在哪裡？', 'Where is the restroom?', 'トイレはどこですか？'],
        ['我不明白', "I don't understand", 'わかりません'],
        ['請說慢一點', 'Please speak slowly', 'ゆっくり話してください'],
        ['我愛你', 'I love you', '愛しています'],
        ['祝你有美好的一天', 'Have a nice day', '良い一日を'],
        ['歡迎使用 FRX OS', 'Welcome to FRX OS', 'FRX OS へようこそ'],
        ['手機', 'Phone', '携帯電話'],
        ['系統設定', 'Settings', '設定']
      ];
      let from = 'zh', to = 'en';
      let text = '你好';
      function translate(t) {
        const idx = { zh: 0, en: 1, ja: 2 }[from], tidx = { zh: 0, en: 1, ja: 2 }[to];
        if (from === to) return t;
        const exact = DICT.find((d) => d[idx] && d[idx].toLowerCase() === t.trim().toLowerCase());
        if (exact) return exact[tidx];
        for (const d of DICT) if (d[idx] && t.includes(d[idx])) return t.replace(d[idx], d[tidx]);
        return null;
      }
      function render() {
        root.innerHTML = '';
        const { body } = U.shell(root, { title: '翻譯', back: false, actions: [{ id: 'swap', icon: 'convert', onClick: () => { const t = from; from = to; to = t; text = output || text; render(); } }] });
        const output = translate(text);
        body.innerHTML = `
          <div class="tr-langs"><select id="tr-from">${Object.entries(LANGS).map(([k, v]) => `<option value="${k}" ${from === k ? 'selected' : ''}>${v}</option>`).join('')}</select><span class="tr-arrow">${iconSvg('chevron-right')}</span><select id="tr-to">${Object.entries(LANGS).map(([k, v]) => `<option value="${k}" ${to === k ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
          <div class="tr-box"><textarea id="tr-input" rows="4" placeholder="輸入要翻譯的文字…">${FRX.esc(text)}</textarea><div class="tr-tools"><button id="tr-clear">${iconSvg('close')}</button><button id="tr-speak-in">${iconSvg('volume')}</button></div></div>
          <div class="tr-divider">${iconSvg('chevron-down')}</div>
          <div class="tr-box out"><div id="tr-output" class="tr-output">${output ? FRX.esc(output) : '<span class="muted">離線詞庫中找不到這個句子</span>'}</div><div class="tr-tools"><button id="tr-copy">${iconSvg('copy')}</button><button id="tr-speak-out">${iconSvg('volume')}</button></div></div>
          <div class="app-section-title">常用語句</div>
          <div class="tr-phrases">${DICT.slice(0, 10).map((d, i) => `<button class="chip" data-p="${i}">${FRX.esc(d[{ zh: 0, en: 1, ja: 2 }[from]])}</button>`).join('')}</div>
          <div class="tr-note">${iconSvg('info')} 離線翻譯使用內建詞庫，不會將文字傳送到任何伺服器。</div>`;
        const input = body.querySelector('#tr-input');
        input.addEventListener('input', () => { text = input.value; const out = translate(text); body.querySelector('#tr-output').innerHTML = out ? FRX.esc(out) : '<span class="muted">離線詞庫中找不到這個句子</span>'; });
        body.querySelector('#tr-from').onchange = (e) => { from = e.target.value; render(); };
        body.querySelector('#tr-to').onchange = (e) => { to = e.target.value; render(); };
        body.querySelector('#tr-clear').onclick = () => { text = ''; render(); };
        body.querySelector('#tr-speak-in').onclick = () => speak(text, from);
        body.querySelector('#tr-speak-out').onclick = () => speak(output || '', to);
        body.querySelector('#tr-copy').onclick = () => { if (output) { navigator.clipboard && navigator.clipboard.writeText(output).catch(() => {}); FRX.toast('已複製翻譯', 'copy'); } };
        body.querySelectorAll('[data-p]').forEach((b) => b.onclick = () => { text = DICT[+b.dataset.p][{ zh: 0, en: 1, ja: 2 }[from]]; render(); });
      }
      function speak(t, lang) {
        if (!t) return;
        if (!window.speechSynthesis) { FRX.toast('此瀏覽器不支援語音', 'info'); return; }
        const u = new SpeechSynthesisUtterance(t);
        u.lang = lang === 'zh' ? 'zh-TW' : lang === 'ja' ? 'ja-JP' : 'en-US';
        speechSynthesis.cancel(); speechSynthesis.speak(u);
      }
      render();
      return () => { if (window.speechSynthesis) speechSynthesis.cancel(); };
    }
  });

  /* ================================= RADIO =============================== */
  FRX.registerApp({
    id: 'radio', name: 'FM 收音機', icon: 'music', bg: 'linear-gradient(135deg,#fb923c,#7c2d12)',
    category: '影音', categoryLabel: '媒體', developer: 'FRX OS',
    component(root) {
      const STATIONS = [
        { f: 89.7, name: 'FRX Classic', genre: '古典樂', note: 62 },
        { f: 91.5, name: 'FRX Pop', genre: '流行音樂', note: 67 },
        { f: 94.3, name: 'FRX Rock', genre: '搖滾', note: 52 },
        { f: 98.7, name: 'FRX Jazz', genre: '爵士', note: 57 },
        { f: 101.1, name: 'FRX News', genre: '新聞談話', note: 48 },
        { f: 103.9, name: 'FRX Electronic', genre: '電子音樂', note: 72 },
        { f: 106.5, name: 'FRX Talk', genre: '廣播節目', note: 55 }
      ];
      let freq = 91.5, playing = false, timer = null, favs = FRX.state.radioFavs || [91.5];
      const st = () => STATIONS.find((s) => Math.abs(s.f - freq) < 0.45);
      function tune(f) {
        freq = Math.max(87.5, Math.min(108, +f));
        const s = st();
        if (playing) { stop(); play(); }
        const el = root.querySelector('#radio-freq'); if (el) el.textContent = freq.toFixed(1);
        const name = root.querySelector('#radio-name');
        if (name) name.textContent = s ? s.name : '沒有訊號';
        const genre = root.querySelector('#radio-genre');
        if (genre) genre.textContent = s ? s.genre : '請調整頻率';
        const sl = root.querySelector('#radio-slider'); if (sl) sl.value = freq;
        const dial = root.querySelector('#radio-dial');
        if (dial) dial.style.transform = `rotate(${((freq - 87.5) / 20.5) * 270 - 135}deg)`;
        root.querySelectorAll('[data-station]').forEach((b) => b.classList.toggle('active', +b.dataset.station === (s && s.f)));
      }
      function play() {
        const s = st();
        if (!s) { FRX.toast('沒有訊號', 'radio'); return; }
        playing = true; FRX.sound('tap');
        let step = 0;
        timer = setInterval(() => {
          const seq = [s.note, s.note + 4, s.note + 7, s.note + 4, s.note + 2, s.note + 5];
          FRX.playTone(440 * Math.pow(2, (seq[step % seq.length] - 69) / 12), 0.3, 'triangle', 0.05);
          step++;
        }, 380);
        const b = root.querySelector('#radio-play'); if (b) b.innerHTML = iconSvg('pause');
        const eq = root.querySelector('#radio-eq'); if (eq) eq.classList.add('on');
      }
      function stop() { playing = false; clearInterval(timer); const b = root.querySelector('#radio-play'); if (b) b.innerHTML = iconSvg('play'); const eq = root.querySelector('#radio-eq'); if (eq) eq.classList.remove('on'); }
      function render() {
        root.innerHTML = '';
        const { body } = U.shell(root, { title: 'FM 收音機', back: false, actions: [{ id: 'power', icon: playing ? 'pause' : 'play', onClick: () => { playing ? stop() : play(); render(); } }] });
        body.innerHTML = `
          <div class="radio-hero">
            <div class="radio-dial-wrap"><div class="radio-dial" id="radio-dial">${iconSvg('compass')}</div></div>
            <div class="radio-freq" id="radio-freq">${freq.toFixed(1)}</div>
            <div class="radio-name" id="radio-name">${st() ? st().name : '沒有訊號'}</div>
            <div class="radio-genre" id="radio-genre">${st() ? st().genre : '請調整頻率'}</div>
            <div class="radio-eq" id="radio-eq">${Array.from({ length: 16 }, (_, i) => `<span style="animation-delay:${i * 0.08}s"></span>`).join('')}</div>
            <input id="radio-slider" type="range" min="87.5" max="108" step="0.1" value="${freq}" class="radio-slider" />
            <div class="radio-ticks"><span>87.5</span><span>98</span><span>108</span></div>
            <button id="radio-play" class="radio-play">${playing ? iconSvg('pause') : iconSvg('play')}</button>
          </div>
          <div class="app-section-title">電台</div>
          <div class="list">${STATIONS.map((s) => `<div class="row" data-station="${s.f}"><span class="row-ico" style="background:rgba(251,146,60,.15);color:#fb923c">${iconSvg('music')}</span><span class="row-main"><span class="row-title">${s.name}</span><span class="row-sub">${s.f.toFixed(1)} MHz · ${s.genre}</span></span><span class="row-end"><button data-fav="${s.f}">${favs.includes(s.f) ? iconSvg('star') : iconSvg('plus')}</button></span></div>`).join('')}</div>
        `;
        body.querySelector('#radio-slider').addEventListener('input', (e) => tune(e.target.value));
        body.querySelector('#radio-play').onclick = () => { playing ? stop() : play(); };
        body.querySelectorAll('[data-station]').forEach((r) => r.addEventListener('click', (e) => {
          if (e.target.closest('[data-fav]')) return;
          tune(+r.dataset.station);
        }));
        body.querySelectorAll('[data-fav]').forEach((b) => b.onclick = (e) => {
          e.stopPropagation();
          const f = +b.dataset.fav;
          favs = favs.includes(f) ? favs.filter((x) => x !== f) : [...favs, f];
          FRX.state.radioFavs = favs; FRX.save(); render();
        });
        tune(freq);
      }
      render();
      return () => stop();
    }
  });

  /* ================================= SKETCH ============================== */
  FRX.registerApp({
    id: 'sketch', name: '白板', icon: 'edit', bg: 'linear-gradient(135deg,#a78bfa,#4c1d95)',
    category: '生產力', categoryLabel: '創作', developer: 'FRX OS',
    component(root) {
      const COLORS = ['#ffffff', '#4fc3f7', '#3ddc84', '#ffd166', '#ff6b6b', '#f48fb1', '#b39ddb', '#ff8a65'];
      let color = '#ffffff', size = 4, erasing = false, drawing = false, last = null, undoStack = [];
      const { body } = U.shell(root, { title: '白板', back: false, actions: [{ id: 'undo', icon: 'refresh', onClick: () => undo() }, { id: 'save', icon: 'download', onClick: () => save() }] });
      body.classList.add('pad-0');
      body.innerHTML = `<div class="sketch-wrap"><canvas id="sketch-canvas"></canvas></div>
        <div class="sketch-tools">
          <div class="sketch-colors">${COLORS.map((c) => `<button class="sketch-color ${c === color ? 'active' : ''}" data-c="${c}" style="background:${c}"></button>`).join('')}</div>
          <div class="sketch-sizes">${[2, 4, 8, 16].map((s) => `<button class="sketch-size ${s === size ? 'active' : ''}" data-s="${s}"><span style="width:${s}px;height:${s}px"></span></button>`).join('')}<button class="sketch-eraser" id="sketch-erase">${iconSvg('trash')}</button><button class="sketch-clear" id="sketch-clear">清除</button></div>
        </div>`;
      const canvas = body.querySelector('#sketch-canvas');
      const ctx = canvas.getContext('2d');
      function resize() {
        const rect = canvas.parentElement.getBoundingClientRect();
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const data = canvas.toDataURL();
        canvas.width = rect.width * dpr; canvas.height = rect.height * dpr;
        canvas.style.width = rect.width + 'px'; canvas.style.height = rect.height + 'px';
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        const img = new Image(); img.onload = () => ctx.drawImage(img, 0, 0, rect.width, rect.height); img.src = data;
      }
      setTimeout(resize, 40);
      window.addEventListener('resize', resize);
      const pos = (e) => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
      canvas.addEventListener('pointerdown', (e) => {
        drawing = true; last = pos(e);
        canvas.setPointerCapture(e.pointerId);
        undoStack.push(canvas.toDataURL());
        if (undoStack.length > 24) undoStack.shift();
        ctx.beginPath(); ctx.arc(last.x, last.y, (erasing ? size * 2.5 : size) / 2, 0, Math.PI * 2);
        ctx.fillStyle = erasing ? 'rgba(0,0,0,1)' : color;
        ctx.globalCompositeOperation = erasing ? 'destination-out' : 'source-over';
        ctx.fill();
      });
      canvas.addEventListener('pointermove', (e) => {
        if (!drawing) return;
        const p = pos(e);
        ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(p.x, p.y);
        ctx.strokeStyle = color; ctx.lineWidth = erasing ? size * 2.5 : size;
        ctx.globalCompositeOperation = erasing ? 'destination-out' : 'source-over';
        ctx.stroke(); last = p;
      });
      const end = () => { drawing = false; last = null; };
      canvas.addEventListener('pointerup', end);
      canvas.addEventListener('pointercancel', end);
      body.querySelectorAll('[data-c]').forEach((b) => b.onclick = () => {
        color = b.dataset.c; erasing = false;
        body.querySelectorAll('.sketch-color').forEach((x) => x.classList.toggle('active', x === b));
        body.querySelector('#sketch-erase').classList.remove('active');
      });
      body.querySelectorAll('[data-s]').forEach((b) => b.onclick = () => {
        size = +b.dataset.s;
        body.querySelectorAll('.sketch-size').forEach((x) => x.classList.toggle('active', x === b));
      });
      body.querySelector('#sketch-erase').onclick = (e) => { erasing = !erasing; e.currentTarget.classList.toggle('active', erasing); FRX.toast(erasing ? '橡皮擦' : '畫筆', 'edit'); };
      body.querySelector('#sketch-clear').onclick = async () => { if (await FRX.confirm('清除畫布？', '', '清除')) { undoStack.push(canvas.toDataURL()); ctx.clearRect(0, 0, canvas.width, canvas.height); } };
      function undo() {
        if (!undoStack.length) { FRX.toast('沒有可復原的動作', 'info'); return; }
        const data = undoStack.pop();
        const img = new Image();
        img.onload = () => { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); ctx.restore(); ctx.drawImage(img, 0, 0, canvas.clientWidth, canvas.clientHeight); };
        img.src = data;
      }
      async function save() {
        const dataUrl = canvas.toDataURL('image/png');
        const thumbC = document.createElement('canvas'); thumbC.width = 180; thumbC.height = Math.round(180 * canvas.height / canvas.width);
        const tctx = thumbC.getContext('2d');
        tctx.fillStyle = '#111'; tctx.fillRect(0, 0, thumbC.width, thumbC.height);
        tctx.drawImage(canvas, 0, 0, thumbC.width, thumbC.height);
        const id = FRX.uid('media');
        FRX.state.photos.unshift({ id, mode: '白板', kind: 'image', thumb: thumbC.toDataURL('image/jpeg', .6), date: Date.now(), favorite: false, zoom: '1.0x' });
        await FRX.mediaPut(id, dataUrl);
        FRX.save();
        FRX.toast('已儲存至相簿', 'gallery');
      }
      return () => window.removeEventListener('resize', resize);
    }
  });
})();
