/* FRX OS · apps part 2: Camera (photo / portrait / video / panorama / slow-mo / timelapse) */
(function () {
  const FRX = window.FRX;

  const MODES = [
    { id: 'photo', label: '相片' },
    { id: 'portrait', label: '人像' },
    { id: 'video', label: '影片' },
    { id: 'panorama', label: '全景' },
    { id: 'slomo', label: '慢動作' },
    { id: 'timelapse', label: '縮時' },
    { id: 'night', label: '夜景' },
    { id: 'pro', label: '專業' }
  ];

  FRX.registerApp({
    id: 'camera', name: '相機', icon: 'camera', bg: 'linear-gradient(135deg,#475569,#0f172a)',
    category: '影音', categoryLabel: '攝影', developer: 'FRX OS', coreApp: true,
    shortcuts: [
      { label: '錄影模式', icon: 'video', action: () => { FRX.openApp('camera', { mode: 'video' }); } },
      { label: '人像模式', icon: 'portrait', action: () => { FRX.openApp('camera', { mode: 'portrait' }); } },
      { label: '全景模式', icon: 'panorama', action: () => { FRX.openApp('camera', { mode: 'panorama' }); } },
      { label: '慢動作', icon: 'slomo', action: () => { FRX.openApp('camera', { mode: 'slomo' }); } },
      { label: '縮時攝影', icon: 'timelapse', action: () => { FRX.openApp('camera', { mode: 'timelapse' }); } }
    ],
    component(root, params) {
      const st = FRX.state;
      let mode = (params && params.mode) || 'photo';
      let facing = 'environment';
      let zoom = 1, grid = true, timerSecs = 0, flashOn = false, torchOn = false;
      let stream = null, videoTrack = null, hasStream = false;
      let recorder = null, chunks = [], recording = false, recSecs = 0, recTimer = null, recStartMode = 'video';
      let tlTimer = null, tlFrames = [], tlActive = false;
      let panoTimer = null, panoFrames = [], panoActive = false;
      let countdownActive = false;

      const modeLabel = (m) => (MODES.find((x) => x.id === m) || MODES[0]).label;

      root.innerHTML = `
        <div class="cam">
          <div class="cam-top">
            <button class="cam-tool" id="cam-flash" aria-label="閃光燈">${iconSvg('flash')}</button>
            <button class="cam-tool" id="cam-timer" aria-label="計時器">${iconSvg('timer3')}</button>
            <button class="cam-tool" id="cam-grid" aria-label="網格">${iconSvg('gridlines')}</button>
            <div class="cam-tool-spacer"></div>
            <button class="cam-tool" id="cam-close" aria-label="關閉">${iconSvg('close')}</button>
          </div>
          <div class="cam-viewport" id="cam-viewport">
            <video id="cam-video" autoplay playsinline muted class="hidden"></video>
            <div id="cam-fallback" class="cam-fallback">
              <div class="cam-fake-scene"></div>
              <div class="cam-fallback-label">${iconSvg('camera')}<span>模擬觀景窗 · 未取得相機權限</span></div>
            </div>
            <div id="cam-grid-lines" class="cam-grid-lines"><i></i><i></i><i></i><i></i></div>
            <div id="cam-focus" class="cam-focus hidden"></div>
            <div id="cam-countdown" class="cam-countdown hidden">3</div>
            <div id="cam-rec-pill" class="cam-rec-pill hidden"><span class="dot"></span><span id="cam-rec-time">00:00</span></div>
            <div id="cam-pano-guide" class="cam-pano-guide hidden">${iconSvg('chevron-left')}<span>緩慢平移手機</span>${iconSvg('chevron-right')}</div>
            <div id="cam-tl-badge" class="cam-tl-badge hidden">0 幀</div>
            <div id="cam-zoom-chips" class="cam-zoom-chips">
              <button data-z="1" class="active">1x</button><button data-z="2">2x</button><button data-z="3.5">3.5x</button>
            </div>
            <div id="cam-modes" class="cam-modes"></div>
          </div>
          <div class="cam-bottom">
            <button id="cam-gallery" class="cam-gallery" aria-label="相簿">${iconSvg('gallery')}</button>
            <div class="cam-shutter-wrap">
              <button id="cam-shutter" class="cam-shutter" aria-label="快門"><span></span></button>
            </div>
            <button id="cam-flip" class="cam-flip" aria-label="切換鏡頭">${iconSvg('flipcamera')}</button>
            <div class="cam-zoom">
              <span>1x</span>
              <input id="cam-zoom" type="range" min="1" max="8" step="0.1" value="1" />
              <span>8x</span>
            </div>
          </div>
        </div>`;

      const $ = (s) => root.querySelector(s);
      const video = $('#cam-video');
      const fallback = $('#cam-fallback');
      const shutter = $('#cam-shutter');

      function renderModes() {
        const host = $('#cam-modes');
        host.innerHTML = MODES.map((m) => `<button class="cam-mode ${m.id === mode ? 'active' : ''}" data-mode="${m.id}">${m.label}${m.id === 'timelapse' && tlActive ? ' · ' + tlFrames.length : ''}</button>`).join('');
        host.querySelectorAll('[data-mode]').forEach((b) => b.onclick = () => {
          if (recording || tlActive || panoActive) { FRX.toast('請先停止目前的拍攝', 'info'); return; }
          mode = b.dataset.mode;
          renderModes(); updateShutter();
          host.scrollIntoView({ inline: 'center', block: 'nearest' });
          FRX.sound('tap');
        });
        const activeEl = host.querySelector('.cam-mode.active');
        if (activeEl) activeEl.scrollIntoView({ inline: 'center', block: 'nearest' });
      }
      function updateShutter() {
        shutter.classList.toggle('video-mode', mode === 'video' || mode === 'slomo');
        shutter.classList.toggle('recording', recording);
        shutter.classList.toggle('timelapse-mode', mode === 'timelapse');
        shutter.innerHTML = recording ? '<span class="rec-square"></span>' : mode === 'timelapse' && tlActive ? '<span class="rec-square"></span>' : '<span></span>';
      }

      /* ---------------- camera stream ---------------- */
      async function startStream() {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { setFallback('此瀏覽器不支援相機'); return false; }
        const allowed = await FRX.requestPermission('camera');
        if (!allowed) { setFallback('相機權限已拒絕 · 模擬模式'); return false; }
        try {
          stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: true }).catch(() => navigator.mediaDevices.getUserMedia({ video: { facingMode: facing } }));
          video.srcObject = stream;
          video.classList.remove('hidden');
          fallback.classList.add('hidden');
          hasStream = true;
          FRX.setPrivacy('camera', true);
          videoTrack = stream.getVideoTracks()[0];
          try {
            const caps = videoTrack.getCapabilities ? videoTrack.getCapabilities() : {};
            if (caps.zoom) { $('#cam-zoom').max = Math.min(8, caps.zoom.max || 8); $('#cam-zoom').min = caps.zoom.min || 1; }
          } catch (e) {}
          return true;
        } catch (err) {
          console.warn('FRX camera error', err);
          setFallback(err && err.name === 'NotAllowedError' ? '相機權限被拒絕 · 模擬模式' : '無法啟動相機 · 模擬模式');
          return false;
        }
      }
      function setFallback(msg) {
        hasStream = false;
        fallback.classList.remove('hidden');
        video.classList.add('hidden');
        const label = fallback.querySelector('.cam-fallback-label span');
        if (label) label.textContent = msg || '模擬觀景窗';
      }
      function stopStream() {
        if (stream) stream.getTracks().forEach((t) => t.stop());
        stream = null; videoTrack = null; hasStream = false; video.srcObject = null;
        FRX.setPrivacy('camera', false);
      }

      /* ---------------- capture helpers ---------------- */
      function dims() {
        if (hasStream && video.videoWidth) return { w: video.videoWidth, h: video.videoHeight };
        return { w: 1080, h: 1920 };
      }
      function drawSynthetic(ctx, w, h) {
        const t = Date.now() / 1000;
        const g = ctx.createLinearGradient(0, 0, w, h);
        g.addColorStop(0, `hsl(${(t * 18) % 360}, 55%, 28%)`);
        g.addColorStop(0.5, `hsl(${(t * 18 + 70) % 360}, 48%, 16%)`);
        g.addColorStop(1, `hsl(${(t * 18 + 160) % 360}, 60%, 9%)`);
        ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 7; i++) {
          ctx.beginPath();
          const r = w * (0.08 + i * 0.03);
          ctx.arc(w * (0.2 + 0.6 * Math.abs(Math.sin(t * 0.3 + i))), h * (0.18 + i * 0.1), r, 0, Math.PI * 2);
          ctx.fillStyle = `hsla(${(t * 22 + i * 48) % 360}, 70%, ${40 + i * 4}%, .2)`;
          ctx.fill();
        }
        ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(0, h * 0.78, w, h * 0.22);
        ctx.fillStyle = 'rgba(255,255,255,.7)';
        ctx.font = `${Math.round(w * 0.035)}px system-ui`;
        ctx.fillText('FRX CAM · SIMULATED VIEWFINDER', w * 0.06, h * 0.86);
        ctx.font = `${Math.round(w * 0.024)}px monospace`;
        ctx.fillText(new Date().toLocaleString('zh-TW'), w * 0.06, h * 0.9);
      }
      function grabFrame(opts) {
        opts = opts || {};
        const { w, h } = dims();
        const canvas = document.createElement('canvas');
        const outW = opts.w || Math.min(w, 1440);
        const outH = Math.round(outW * h / w);
        canvas.width = outW; canvas.height = outH;
        const ctx = canvas.getContext('2d');
        if (hasStream && video.readyState >= 2) {
          const crop = 1 / zoom;
          const sw = w * crop, sh = h * crop;
          const sx = (w - sw) / 2, sy = (h - sh) / 2;
          ctx.drawImage(video, sx, sy, sw, sh, 0, 0, outW, outH);
        } else {
          drawSynthetic(ctx, outW, outH);
        }
        return canvas;
      }
      function portraitEffect(canvas) {
        const ctx = canvas.getContext('2d');
        const w = canvas.width, h = canvas.height;
        const tmp = document.createElement('canvas'); tmp.width = w; tmp.height = h;
        const t = tmp.getContext('2d');
        t.filter = 'blur(9px)';
        t.drawImage(canvas, 0, 0);
        t.filter = 'none';
        t.globalCompositeOperation = 'destination-in';
        const g = t.createRadialGradient(w / 2, h * 0.45, Math.min(w, h) * 0.18, w / 2, h * 0.45, Math.min(w, h) * 0.62);
        g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.7, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,1)');
        t.fillStyle = g; t.fillRect(0, 0, w, h);
        ctx.drawImage(tmp, 0, 0);
        const vg = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.75);
        vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.28)');
        ctx.fillStyle = vg; ctx.fillRect(0, 0, w, h);
      }
      function nightEffect(canvas) {
        const ctx = canvas.getContext('2d');
        const w = canvas.width, h = canvas.height;
        ctx.filter = 'brightness(1.22) contrast(1.12) saturate(1.15)';
        ctx.drawImage(canvas, 0, 0);
        ctx.filter = 'none';
        ctx.fillStyle = 'rgba(10,20,60,.08)'; ctx.fillRect(0, 0, w, h);
      }
      function thumbFromDataUrl(dataUrl) {
        return new Promise((resolve) => {
          const img = new Image();
          img.onload = () => {
            const c = document.createElement('canvas');
            const w = 180, h = Math.round(w * img.height / img.width);
            c.width = w; c.height = h;
            c.getContext('2d').drawImage(img, 0, 0, w, h);
            resolve(c.toDataURL('image/jpeg', 0.6));
          };
          img.onerror = () => resolve('');
          img.src = dataUrl;
        });
      }
      function thumbFromCanvas(canvas) {
        const c = document.createElement('canvas');
        const w = 180, h = Math.round(w * canvas.height / canvas.width);
        c.width = w; c.height = h;
        c.getContext('2d').drawImage(canvas, 0, 0, w, h);
        return c.toDataURL('image/jpeg', 0.6);
      }
      async function saveImage(dataUrl, thumb, m) {
        const id = FRX.uid('media');
        st.photos.unshift({ id, mode: modeLabel(m), kind: 'image', thumb: thumb || await thumbFromDataUrl(dataUrl), date: Date.now(), favorite: false, zoom: zoom.toFixed(1) + 'x' });
        await FRX.mediaPut(id, dataUrl);
        FRX.save();
        renderGalleryThumb();
      }
      async function saveVideo(blob, thumb, m) {
        const id = FRX.uid('media');
        st.photos.unshift({ id, mode: modeLabel(m), kind: 'video', thumb: thumb || '', date: Date.now(), favorite: false, zoom: zoom.toFixed(1) + 'x', duration: recSecs });
        await FRX.mediaPut(id, blob);
        FRX.save();
        renderGalleryThumb();
      }
      function renderGalleryThumb() {
        const btn = $('#cam-gallery');
        if (!btn) return;
        const last = st.photos[0];
        if (last && last.thumb) {
          btn.innerHTML = `<img src="${last.thumb}" alt="" />${last.kind === 'video' ? `<span class="cg-play">${iconSvg('play')}</span>` : ''}`;
        } else btn.innerHTML = iconSvg('gallery');
        btn.onclick = () => FRX.openApp('gallery');
      }

      /* ---------------- flash / torch ---------------- */
      async function applyTorch(on) {
        if (!videoTrack) return false;
        try {
          await videoTrack.applyConstraints({ advanced: [{ torch: on }] });
          return true;
        } catch (e) { return false; }
      }
      function screenFlash() {
        const fl = document.createElement('div');
        fl.style.cssText = 'position:absolute;inset:0;background:#fff;z-index:30;opacity:.95;pointer-events:none;transition:opacity .3s';
        $('#cam-viewport').appendChild(fl);
        requestAnimationFrame(() => { fl.style.opacity = '0'; });
        setTimeout(() => fl.remove(), 330);
      }

      /* ---------------- shutter ---------------- */
      async function withCountdown(fn) {
        if (countdownActive) return;
        if (!timerSecs) return fn();
        countdownActive = true;
        const cd = $('#cam-countdown');
        cd.classList.remove('hidden');
        for (let i = timerSecs; i > 0; i--) {
          cd.textContent = i;
          FRX.sound('tick');
          await FRX.wait(1000);
        }
        cd.classList.add('hidden');
        countdownActive = false;
        fn();
      }

      async function capturePhoto() {
        const m = mode === 'night' ? 'night' : mode === 'pro' ? 'pro' : mode === 'portrait' ? 'portrait' : 'photo';
        const canvas = grabFrame();
        if (mode === 'portrait') portraitEffect(canvas);
        if (mode === 'night') nightEffect(canvas);
        if (flashOn && !(await applyTorch(false))) screenFlash();
        const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
        await saveImage(dataUrl, thumbFromCanvas(canvas), m);
        FRX.sound('shutter');
        shutter.classList.add('snap');
        setTimeout(() => shutter.classList.remove('snap'), 180);
        FRX.toast('相片已儲存至相簿', 'gallery');
      }

      function startVideoRecord() {
        const isSlomo = mode === 'slomo';
        recStartMode = isSlomo ? 'slomo' : 'video';
        if (!hasStream) { FRX.toast('需要相機權限才能錄影', 'warning'); return; }
        let rec;
        try {
          const mime = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'].find((m) => window.MediaRecorder && MediaRecorder.isTypeSupported(m));
          rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
        } catch (e) { FRX.toast('此瀏覽器不支援錄影', 'warning'); return; }
        recorder = rec; chunks = [];
        rec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
        rec.onstop = async () => {
          const blob = new Blob(chunks, { type: rec.mimeType || 'video/webm' });
          const c = document.createElement('canvas');
          const vw = video.videoWidth || 720, vh = video.videoHeight || 1280;
          c.width = 180; c.height = Math.round(180 * vh / vw);
          try { c.getContext('2d').drawImage(video, 0, 0, c.width, c.height); } catch (e) {}
          await saveVideo(blob, c.toDataURL('image/jpeg', 0.6), recStartMode);
          FRX.toast('影片已儲存至相簿', 'gallery');
        };
        rec.start();
        recording = true; recSecs = 0;
        $('#cam-rec-pill').classList.remove('hidden');
        updateShutter();
        recTimer = setInterval(() => {
          recSecs++;
          const el = $('#cam-rec-time');
          if (el) el.textContent = String(Math.floor(recSecs / 60)).padStart(2, '0') + ':' + String(recSecs % 60).padStart(2, '0');
        }, 1000);
        FRX.sound('tap');
      }
      function stopVideoRecord() {
        if (recorder && recorder.state !== 'inactive') recorder.stop();
        recording = false;
        clearInterval(recTimer);
        $('#cam-rec-pill').classList.add('hidden');
        updateShutter();
      }

      function startTimelapse() {
        tlFrames = []; tlActive = true;
        updateShutter(); renderModes();
        const badge = $('#cam-tl-badge');
        badge.classList.remove('hidden');
        tlTimer = setInterval(() => {
          const c = grabFrame({ w: 480 });
          tlFrames.push(c.toDataURL('image/jpeg', 0.75));
          badge.textContent = tlFrames.length + ' 幀';
          renderModes();
          FRX.sound('tick');
          if (tlFrames.length >= 24) stopTimelapse();
        }, 1400);
      }
      async function stopTimelapse() {
        clearInterval(tlTimer); tlActive = false;
        $('#cam-tl-badge').classList.add('hidden');
        updateShutter(); renderModes();
        if (!tlFrames.length) return;
        const imgs = await Promise.all(tlFrames.map((u) => new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = u; })));
        const valid = imgs.filter(Boolean);
        const cols = 4, rows = Math.ceil(valid.length / cols);
        const cw = 260, ch = Math.round(cw * 16 / 9);
        const canvas = document.createElement('canvas');
        canvas.width = cols * cw; canvas.height = rows * ch;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#000'; ctx.fillRect(0, 0, canvas.width, canvas.height);
        valid.forEach((im, i) => ctx.drawImage(im, (i % cols) * cw, Math.floor(i / cols) * ch, cw, ch));
        await saveImage(canvas.toDataURL('image/jpeg', 0.85), thumbFromCanvas(canvas), 'timelapse');
        FRX.toast(`縮時攝影完成（${valid.length} 幀）`, 'timelapse');
        tlFrames = [];
      }

      function startPanorama() {
        panoFrames = []; panoActive = true;
        $('#cam-pano-guide').classList.remove('hidden');
        FRX.toast('請緩慢向左平移手機', 'panorama');
        panoTimer = setInterval(() => {
          const c = grabFrame({ w: 480 });
          panoFrames.push(c.toDataURL('image/jpeg', 0.8));
          FRX.sound('tick');
          if (panoFrames.length >= 10) stopPanorama();
        }, 260);
      }
      async function stopPanorama() {
        clearInterval(panoTimer); panoActive = false;
        $('#cam-pano-guide').classList.add('hidden');
        if (!panoFrames.length) return;
        const imgs = await Promise.all(panoFrames.map((u) => new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = u; })));
        const valid = imgs.filter(Boolean);
        if (!valid.length) return;
        const fw = 480, fh = Math.round(480 * valid[0].height / valid[0].width);
        const canvas = document.createElement('canvas');
        canvas.width = fw + (valid.length - 1) * 220; canvas.height = fh;
        const ctx = canvas.getContext('2d');
        valid.forEach((im, i) => {
          ctx.save();
          ctx.beginPath(); ctx.rect(i * 220, 0, 220, fh); ctx.clip();
          ctx.drawImage(im, -i * 20, 0, fw, fh);
          ctx.restore();
        });
        await saveImage(canvas.toDataURL('image/jpeg', 0.85), thumbFromCanvas(canvas), 'panorama');
        FRX.toast('全景相片已儲存', 'panorama');
        panoFrames = [];
      }

      shutter.onclick = async () => {
        if (mode === 'panorama' && !panoActive) return withCountdown(startPanorama);
        if (mode === 'timelapse') { tlActive ? stopTimelapse() : startTimelapse(); return; }
        if (mode === 'video' || mode === 'slomo') { recording ? stopVideoRecord() : withCountdown(startVideoRecord); return; }
        withCountdown(capturePhoto);
      };

      /* ---------------- controls ---------------- */
      $('#cam-flip').onclick = async () => {
        if (recording) return;
        facing = facing === 'environment' ? 'user' : 'environment';
        stopStream();
        await startStream();
      };
      $('#cam-close').onclick = () => FRX.closeApp();
      $('#cam-grid').onclick = (e) => {
        grid = !grid;
        $('#cam-grid-lines').classList.toggle('hidden', !grid);
        e.currentTarget.style.color = grid ? '#fff' : 'rgba(255,255,255,.4)';
      };
      $('#cam-timer').onclick = (e) => {
        timerSecs = timerSecs === 0 ? 3 : timerSecs === 3 ? 10 : 0;
        e.currentTarget.innerHTML = timerSecs ? `<span class="cam-timer-num">${timerSecs}</span>` : iconSvg('timer3');
        e.currentTarget.style.color = timerSecs ? '#ffd166' : '#fff';
      };
      $('#cam-flash').onclick = (e) => {
        flashOn = !flashOn;
        e.currentTarget.style.color = flashOn ? '#ffd166' : '#fff';
        if (flashOn) applyTorch(true); else applyTorch(false);
      };
      const zoomInput = $('#cam-zoom');
      zoomInput.addEventListener('input', () => {
        zoom = +zoomInput.value;
        video.style.transform = `scale(${Math.min(zoom, 4)})`;
        document.querySelectorAll('#cam-zoom-chips button').forEach((b) => b.classList.toggle('active', Math.abs(+b.dataset.z - zoom) < 0.25));
        const fl = $('#cam-fallback .cam-fake-scene');
        if (fl) fl.style.transform = `scale(${Math.min(zoom, 4)})`;
      });
      document.querySelectorAll('#cam-zoom-chips button').forEach((b) => b.onclick = () => { zoomInput.value = b.dataset.z; zoomInput.dispatchEvent(new Event('input')); });
      $('#cam-viewport').addEventListener('pointerdown', (e) => {
        if (e.target.closest('button, input, .cam-modes')) return;
        const f = $('#cam-focus');
        f.style.left = e.offsetX - 26 + 'px'; f.style.top = e.offsetY - 26 + 'px';
        f.classList.remove('hidden'); f.classList.add('pop');
        setTimeout(() => f.classList.remove('pop'), 420);
        setTimeout(() => f.classList.add('hidden'), 1600);
      });

      renderModes(); updateShutter(); renderGalleryThumb();
      $('#cam-grid-lines').classList.toggle('hidden', !grid);
      startStream();

      return () => {
        stopStream();
        clearInterval(recTimer); clearInterval(tlTimer); clearInterval(panoTimer);
        if (recorder && recorder.state !== 'inactive') { try { recorder.stop(); } catch (e) {} }
        applyTorch(false);
      };
    }
  });
})();
