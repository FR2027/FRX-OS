/* FRX OS · apps part 3: Gallery, Contacts, Notes */
(function () {
  const FRX = window.FRX;
  const U = FRX.ui;

  /* ================================ GALLERY ============================== */
  FRX.registerApp({
    id: 'gallery', name: '相簿', icon: 'gallery', bg: 'linear-gradient(135deg,#f59e0b,#c2410c)',
    category: '影音', categoryLabel: '媒體', developer: 'FRX OS', coreApp: true,
    component(root) {
      const st = FRX.state;
      let filter = 'images';
      let viewerOpen = false;
      let objectUrls = [];
      function items() {
        if (filter === 'images') return st.photos.filter((p) => p.kind === 'image');
        if (filter === 'videos') return st.photos.filter((p) => p.kind === 'video');
        return st.photos.filter((p) => p.favorite);
      }
      function render() {
        viewerOpen = false;
        FRX._appBack = null;
        root.innerHTML = '';
        const { body } = U.shell(root, { title: '相簿', back: false, actions: [{ id: 'camera', icon: 'camera', label: '相機', onClick: () => FRX.openApp('camera') }] });
        body.innerHTML = `
          <div class="tabs" id="gal-tabs">
            <button class="tab ${filter === 'images' ? 'active' : ''}" data-f="images">相片</button>
            <button class="tab ${filter === 'videos' ? 'active' : ''}" data-f="videos">影片</button>
            <button class="tab ${filter === 'fav' ? 'active' : ''}" data-f="fav">收藏</button>
          </div>
          <div class="gal-grid" id="gal-grid"></div>`;
        const grid = body.querySelector('#gal-grid');
        const list = items();
        grid.innerHTML = list.length ? list.map((p) => `
          <button class="gal-cell" data-id="${p.id}">
            ${p.thumb ? `<img src="${p.thumb}" alt="" loading="lazy" />` : `<span class="gal-nothumb">${iconSvg(p.kind === 'video' ? 'video' : 'image')}</span>`}
            ${p.kind === 'video' ? `<span class="gal-play">${iconSvg('play')}</span>` : ''}
            ${p.favorite ? `<span class="gal-fav">${iconSvg('heart')}</span>` : ''}
            <span class="gal-mode">${FRX.esc(p.mode || '')}</span>
          </button>`).join('') : U.empty(filter === 'videos' ? '沒有影片' : '沒有相片', 'image');
        grid.querySelectorAll('[data-id]').forEach((c) => c.onclick = () => openViewer(c.dataset.id));
        body.querySelectorAll('[data-f]').forEach((b) => b.onclick = () => { filter = b.dataset.f; render(); });
      }
      async function openViewer(id) {
        const p = st.photos.find((x) => x.id === id);
        if (!p) return;
        const data = await FRX.mediaGet(id);
        viewerOpen = true;
        FRX._appBack = () => { closeViewer(); return true; };
        const ov = FRX.el('div', { class: 'gallery-viewer' });
        let stage = '';
        if (p.kind === 'video' && data instanceof Blob) {
          const url = URL.createObjectURL(data);
          objectUrls.push(url);
          stage = `<video src="${url}" controls autoplay playsinline ${p.mode && p.mode.includes('慢') ? 'class="slowmo"' : ''}></video>`;
        } else if (typeof data === 'string') {
          stage = `<img src="${data}" alt="" />`;
        } else {
          stage = `<div class="gv-missing">${iconSvg('image')}<span>媒體檔案已遺失</span></div>`;
        }
        ov.innerHTML = `
          <div class="gv-top">
            <button class="icon-btn" data-close>${iconSvg('close')}</button>
            <div class="gv-meta"><b>${FRX.esc(p.mode || '相片')}</b><span>${new Date(p.date).toLocaleString('zh-TW', { hour12: false })} · ${p.zoom || ''}</span></div>
            <button class="icon-btn ${p.favorite ? 'fav' : ''}" data-fav>${iconSvg('heart')}</button>
            <button class="icon-btn" data-info>${iconSvg('info')}</button>
          </div>
          <div class="gv-stage">${stage}</div>
          <div class="gv-bottom">
            <button data-share>${iconSvg('share')}<span>分享</span></button>
            <button data-wall>${iconSvg('image')}<span>桌布</span></button>
            <button data-zoomout>${iconSvg('zoomout')}<span>縮小</span></button>
            <button data-zoomin>${iconSvg('zoom-in')}<span>放大</span></button>
            <button data-delete class="danger">${iconSvg('trash')}<span>刪除</span></button>
          </div>`;
        root.appendChild(ov);
        const mediaEl = ov.querySelector('.gv-stage img, .gv-stage video');
        if (mediaEl && mediaEl.tagName === 'VIDEO' && p.mode && p.mode.includes('慢')) mediaEl.playbackRate = 0.35;
        let scale = 1;
        const setScale = (v) => { scale = Math.max(0.5, Math.min(6, v)); if (mediaEl) mediaEl.style.transform = `scale(${scale})`; };
        ov.querySelector('[data-close]').onclick = closeViewer;
        ov.querySelector('[data-fav]').onclick = (e) => { p.favorite = !p.favorite; FRX.save(); e.currentTarget.classList.toggle('fav', p.favorite); };
        ov.querySelector('[data-info]').onclick = () => FRX.alert('媒體資訊', `模式：${FRX.esc(p.mode)}<br>類型：${p.kind === 'video' ? '影片' : '相片'}<br>日期：${new Date(p.date).toLocaleString('zh-TW', { hour12: false })}<br>ID：${FRX.esc(p.id)}`);
        ov.querySelector('[data-share]').onclick = async () => {
          if (navigator.share && data) {
            try { if (typeof data === 'string') { const blob = await (await fetch(data)).blob(); await navigator.share({ files: [new File([blob], 'frx-media.jpg', { type: blob.type })] }); } else await navigator.share({ title: 'FRX 媒體' }); } catch (e) {}
          } else { FRX.toast('已複製媒體連結', 'copy'); }
        };
        ov.querySelector('[data-wall]').onclick = async () => {
          if (p.kind !== 'image' || typeof data !== 'string') { FRX.toast('僅相片可設為桌布', 'info'); return; }
          const compressed = await compressWallpaper(data);
          st.customWallpaper = compressed;
          FRX.applyTheme(); FRX.save();
          FRX.toast('已設為桌布', 'check');
        };
        ov.querySelector('[data-zoomin]').onclick = () => setScale(scale + 0.4);
        ov.querySelector('[data-zoomout]').onclick = () => setScale(scale - 0.4);
        ov.querySelector('[data-delete]').onclick = async () => {
          if (!(await FRX.confirm('刪除媒體？', '此動作無法復原。', '刪除'))) return;
          st.photos = st.photos.filter((x) => x.id !== id);
          await FRX.mediaDelete(id);
          FRX.save(); closeViewer(); render();
        };
      }
      function closeViewer() {
        const ov = root.querySelector('.gallery-viewer');
        if (ov) ov.remove();
        objectUrls.forEach((u) => URL.revokeObjectURL(u));
        objectUrls = [];
        viewerOpen = false;
        FRX._appBack = null;
      }
      function compressWallpaper(dataUrl) {
        return new Promise((resolve) => {
          const img = new Image();
          img.onload = () => {
            const c = document.createElement('canvas');
            const w = Math.min(540, img.width);
            c.width = w; c.height = Math.round(w * img.height / img.width);
            c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
            resolve(c.toDataURL('image/jpeg', 0.72));
          };
          img.onerror = () => resolve(dataUrl);
          img.src = dataUrl;
        });
      }
      render();
      return () => objectUrls.forEach((u) => URL.revokeObjectURL(u));
    }
  });

  /* =============================== CONTACTS ============================== */
  FRX.registerApp({
    id: 'contacts', name: '聯絡人', icon: 'contacts', bg: 'linear-gradient(135deg,#0284c7,#1e40af)',
    category: '通訊', categoryLabel: '通訊', developer: 'FRX OS',
    component(root) {
      const st = FRX.state;
      const colors = ['#4fc3f7', '#3ddc84', '#ffb74d', '#f48fb1', '#b39ddb', '#ff8a65'];
      let q = '';
      function render() {
        FRX._appBack = null;
        root.innerHTML = '';
        const { body } = U.shell(root, { title: '聯絡人', back: false, actions: [{ id: 'add', icon: 'plus', label: '新增聯絡人', onClick: () => editContact(null) }] });
        const favs = st.contacts.filter((c) => c.fav);
        const list = st.contacts.filter((c) => (c.name + c.phone).toLowerCase().includes(q.toLowerCase()));
        body.innerHTML = `
          <div class="search-bar">${iconSvg('search')}<input id="ct-search" placeholder="搜尋聯絡人" value="${FRX.esc(q)}" /></div>
          ${favs.length && !q ? `<div class="app-section-title">常用聯絡人</div><div class="ct-favs">${favs.map((c) => `<button class="ct-fav" data-c="${c.id}">${U.avatar(c.name, c.color, 46)}<span>${FRX.esc(c.name.split(' ')[0])}</span></button>`).join('')}</div>` : ''}
          <div class="app-section-title">所有聯絡人 · ${list.length}</div>
          <div class="list">${list.map((c) => `<div class="row" data-c="${c.id}">${U.avatar(c.name, c.color, 38)}<span class="row-main"><span class="row-title">${FRX.esc(c.name)}</span><span class="row-sub">${FRX.esc(c.phone)}</span></span><span class="row-end">${iconSvg('chevron-right')}</span></div>`).join('') || U.empty('沒有聯絡人', 'contacts')}</div>`;
        body.querySelector('#ct-search').addEventListener('input', (e) => { q = e.target.value; render(); const inp = root.querySelector('#ct-search'); if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); } });
        body.querySelectorAll('[data-c]').forEach((r) => r.onclick = () => detail(st.contacts.find((c) => c.id === r.dataset.c)));
      }
      function detail(c) {
        if (!c) return;
        root.innerHTML = '';
        FRX._appBack = () => { render(); return true; };
        const { body } = U.shell(root, { title: c.name, onBack: () => { render(); } });
        body.innerHTML = `
          <div class="ct-detail">
            ${U.avatar(c.name, c.color, 92)}
            <h3>${FRX.esc(c.name)}</h3>
            <div class="ct-detail-sub">FRX 聯絡人</div>
          </div>
          <div class="ct-actions">
            <button data-a="call">${iconSvg('phone')}<span>通話</span></button>
            <button data-a="msg">${iconSvg('message')}<span>訊息</span></button>
            <button data-a="mail">${iconSvg('mail')}<span>電子郵件</span></button>
          </div>
          <div class="card ct-info-card"><div class="row">${iconSvg('phone')}<span class="row-main"><span class="row-title">${FRX.esc(c.phone)}</span><span class="row-sub">行動電話</span></span></div>
          ${c.email ? `<div class="row">${iconSvg('mail')}<span class="row-main"><span class="row-title">${FRX.esc(c.email)}</span><span class="row-sub">電子郵件</span></span></div>` : ''}</div>
          <div class="btn-row" style="margin-top:14px">
            <button class="btn ghost" data-a="fav">${iconSvg('star')}${c.fav ? '取消常用' : '設為常用'}</button>
            <button class="btn ghost" data-a="edit">${iconSvg('edit')}編輯</button>
            <button class="btn danger" data-a="del">${iconSvg('trash')}刪除</button>
          </div>`;
        body.querySelectorAll('[data-a]').forEach((b) => b.onclick = async () => {
          const a = b.dataset.a;
          if (a === 'call') FRX.startCall(c.name, c.phone);
          if (a === 'msg') { FRX.openApp('messages'); }
          if (a === 'mail') { FRX.openApp('mail'); }
          if (a === 'fav') { c.fav = !c.fav; FRX.save(); detail(c); }
          if (a === 'edit') editContact(c);
          if (a === 'del') {
            if (await FRX.confirm('刪除聯絡人？', FRX.esc(c.name) + ' 將被永久刪除。', '刪除')) {
              st.contacts = st.contacts.filter((x) => x.id !== c.id);
              FRX.save(); render();
            }
          }
        });
      }
      async function editContact(c) {
        const v = await U.formDialog({
          title: c ? '編輯聯絡人' : '新增聯絡人',
          fields: [
            { name: 'name', label: '姓名', value: c ? c.name : '', placeholder: '輸入姓名' },
            { name: 'phone', label: '電話號碼', value: c ? c.phone : '', type: 'tel', inputmode: 'tel' },
            { name: 'email', label: '電子郵件（選填）', value: c ? c.email || '' : '', type: 'email' }
          ],
          okText: c ? '儲存' : '新增'
        });
        if (!v || !v.name.trim()) return;
        if (c) { c.name = v.name.trim(); c.phone = v.phone.trim(); c.email = v.email.trim(); }
        else st.contacts.push({ id: FRX.uid('c'), name: v.name.trim(), phone: v.phone.trim() || '+886 900 000 000', email: v.email.trim(), fav: false, color: colors[st.contacts.length % colors.length] });
        FRX.save(); render();
      }
      render();
    }
  });

  /* ================================= NOTES =============================== */
  FRX.registerApp({
    id: 'notes', name: '記事本', icon: 'notes', bg: 'linear-gradient(135deg,#facc15,#a16207)',
    category: '生產力', categoryLabel: '生產力', developer: 'FRX OS',
    shortcuts: [{ label: '新增記事', icon: 'plus', action: () => { FRX.state.notes.unshift({ id: FRX.uid('n'), title: '新記事', body: '', updated: Date.now() }); FRX.save(); FRX.openApp('notes'); } }],
    component(root) {
      const st = FRX.state;
      let q = '';
      function render() {
        FRX._appBack = null;
        root.innerHTML = '';
        const { body } = U.shell(root, { title: '記事本', back: false, actions: [{ id: 'add', icon: 'plus', label: '新增', onClick: () => { st.notes.unshift({ id: FRX.uid('n'), title: '新記事', body: '', updated: Date.now() }); FRX.save(); edit(st.notes[0]); } }] });
        const list = st.notes.filter((n) => (n.title + n.body).toLowerCase().includes(q.toLowerCase()));
        body.innerHTML = `<div class="search-bar">${iconSvg('search')}<input id="nt-search" placeholder="搜尋記事" value="${FRX.esc(q)}" /></div>
          <div class="notes-grid">${list.map((n) => `<button class="note-card" data-n="${n.id}"><b>${FRX.esc(n.title || '未命名')}</b><span>${FRX.esc((n.body || '').slice(0, 90) || '空白記事')}</span><small>${new Date(n.updated).toLocaleString('zh-TW', { hour12: false })}</small></button>`).join('') || U.empty('沒有記事', 'notes')}</div>`;
        body.querySelector('#nt-search').addEventListener('input', (e) => { q = e.target.value; render(); const i = root.querySelector('#nt-search'); if (i) i.focus(); });
        body.querySelectorAll('[data-n]').forEach((b) => b.onclick = () => edit(st.notes.find((n) => n.id === b.dataset.n)));
      }
      function edit(n) {
        if (!n) return;
        root.innerHTML = '';
        FRX._appBack = () => { render(); return true; };
        const { body } = U.shell(root, {
          title: '記事', onBack: () => render(),
          actions: [{ id: 'del', icon: 'trash', label: '刪除', onClick: async () => { if (await FRX.confirm('刪除記事？', '', '刪除')) { st.notes = st.notes.filter((x) => x.id !== n.id); FRX.save(); render(); } } }]
        });
        body.innerHTML = `<input id="note-title" class="note-title-input" value="${FRX.esc(n.title)}" placeholder="標題" />
          <textarea id="note-body" class="note-body-input" placeholder="開始輸入…">${FRX.esc(n.body)}</textarea>
          <div class="note-meta">上次儲存：${new Date(n.updated).toLocaleString('zh-TW', { hour12: false })}</div>`;
        const title = body.querySelector('#note-title'), bodyEl = body.querySelector('#note-body');
        const sync = () => { n.title = title.value; n.body = bodyEl.value; n.updated = Date.now(); };
        title.addEventListener('input', () => { sync(); FRX.save(); });
        bodyEl.addEventListener('input', () => { sync(); FRX.save(); });
        setTimeout(() => bodyEl.focus(), 100);
      }
      render();
    }
  });
})();
