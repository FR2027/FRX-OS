/* FRX OS · launcher, app drawer, home edit mode */
(function () {
  const FRX = window.FRX;
  const $ = (id) => document.getElementById(id);
  let homePage = 0;
  let editing = false;

  /* ------------------------------ icon node ------------------------------ */
  function appNode(app, opts) {
    const o = opts || {};
    const badge = (FRX.state.notifications || []).filter((n) => n.app === app.id).length;
    const node = FRX.el('button', { class: 'app-node', 'data-app': app.id, 'data-page': o.page != null ? o.page : '', 'data-index': o.index != null ? o.index : '', 'aria-label': app.name });
    node.innerHTML = `
      ${o.remove ? '<span class="remove-badge">×</span>' : ''}
      <span class="icon-wrap" data-pattern="${patternFor(app)}" style="background:${app.bg}">${appIconSvg(app)}${badge && !editing ? `<span class="badge-dot">${badge > 9 ? '9+' : badge}</span>` : ''}</span>
      <span class="label">${FRX.esc(app.name)}</span>`;
    return node;
  }
  function patternFor(app) {
    return { '通訊': 'ring', '系統': 'grid', '影音': 'stripe', '生產力': 'arc', '生活': 'glow', '娛樂': 'dots' }[app.category] || 'glow';
  }

  /* ------------------------------ HOME ----------------------------------- */
  FRX.renderHome = function () {
    const st = FRX.state;
    const pagesHost = $('home-pages');
    if (!pagesHost) return;
    const pages = st.homePages && st.homePages.length ? st.homePages : [[]];
    homePage = Math.max(0, Math.min(homePage, pages.length - 1));
    pagesHost.innerHTML = '';
    pages.forEach((ids, pi) => {
      const page = FRX.el('div', { class: 'home-page' + (st.gridCols === 5 ? ' grid-5' : ''), 'data-page': pi });
      ids.forEach((id, idx) => {
        const app = FRX.getApp(id);
        if (!app) return;
        page.appendChild(appNode(app, { page: pi, index: idx, remove: editing }));
      });
      // tap empty area (including padding) to exit/edit handled below
      pagesHost.appendChild(page);
    });
    pagesHost.style.transform = `translateX(-${homePage * 100}%)`;
    const dots = $('home-dots');
    if (dots) {
      dots.innerHTML = pages.map((_, i) => `<button class="home-dot ${i === homePage ? 'active' : ''}" data-dot="${i}"></button>`).join('');
      dots.querySelectorAll('[data-dot]').forEach((d) => d.addEventListener('click', () => { homePage = +d.dataset.dot; FRX.renderHome(); }));
    }
    const dock = $('dock');
    if (dock) {
      dock.innerHTML = '';
      (st.dock || []).forEach((id) => { const a = FRX.getApp(id); if (a) dock.appendChild(appNode(a, {})); });
    }
    const widget = $('home-widget');
    if (widget) {
      widget.classList.toggle('hidden', !st.homeWidgetVisible);
      widget.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px">
          <div>
            <div style="font-size:9px;letter-spacing:.1em;color:var(--accent);font-family:var(--mono)">FRX SYSTEM</div>
            <div style="font-size:13px;font-weight:650;margin-top:3px">${FRX.esc(st.device.name)}</div>
            <div style="font-size:10px;color:var(--text-dim)">Android ${st.device.android} · ${st.device.kernel}</div>
          </div>
          <div style="text-align:right">
            <div style="font-size:17px;font-weight:700;color:var(--ok)">${Math.round(FRX.battery.level)}%</div>
            <div style="font-size:9px;color:var(--text-dim)">${st.installed.length} APPS</div>
          </div>
        </div>`;
    }
    document.getElementById('home')?.classList.toggle('home-editing', editing);
    const chip = $('home-edit-chip');
    if (chip) chip.classList.toggle('hidden', !editing);
    const panel = $('home-edit-panel');
    if (panel) {
      panel.classList.toggle('hidden', !editing);
      if (editing) renderEditPanel();
    }
    FRX.renderStatusBar();
    bindHomeNodes();
    FRX.save();
  };

  function bindHomeNodes() {
    document.querySelectorAll('#home .app-node').forEach((node) => {
      let pressTimer = null, moved = false, startX = 0, startY = 0, ghost = null, targetNode = null, longFired = false;
      const appId = node.dataset.app;
      const app = FRX.getApp(appId);
      const clear = () => { clearTimeout(pressTimer); };
      node.addEventListener('pointerdown', (e) => {
        if (e.button !== undefined && e.button !== 0) return;
        moved = false; longFired = false; startX = e.clientX; startY = e.clientY;
        pressTimer = setTimeout(() => {
          longFired = true;
          if (!editing) { openAppMenu(app); return; }
          const rect = node.getBoundingClientRect();
          ghost = node.cloneNode(true);
          ghost.style.cssText = `position:fixed;left:${rect.left}px;top:${rect.top}px;width:${rect.width}px;height:${rect.height}px;z-index:999;pointer-events:none;opacity:.9;transform:scale(1.08);`;
          document.body.appendChild(ghost);
          node.classList.add('dragging');
        }, editing ? 180 : 520);
        try { node.setPointerCapture(e.pointerId); } catch (err) {}
      });
      node.addEventListener('pointermove', (e) => {
        if (Math.abs(e.clientX - startX) > 8 || Math.abs(e.clientY - startY) > 8) {
          if (!ghost) clear();
          moved = true;
        }
        if (!ghost) return;
        ghost.style.left = e.clientX - 32 + 'px';
        ghost.style.top = e.clientY - 36 + 'px';
        const el = document.elementFromPoint(e.clientX, e.clientY);
        const target = el && el.closest('.app-node');
        document.querySelectorAll('.app-node.drop-target').forEach((n) => n.classList.remove('drop-target'));
        if (target && target !== node) { target.classList.add('drop-target'); targetNode = target; } else targetNode = null;
      });
      node.addEventListener('pointerup', (e) => {
        clear();
        if (e.target.closest('.remove-badge')) {
          const pg = +node.dataset.page, ix = +node.dataset.index;
          if (!isNaN(pg) && !isNaN(ix) && FRX.state.homePages[pg]) {
            FRX.state.homePages[pg].splice(ix, 1);
            FRX.save(); FRX.sound('tap'); FRX.renderHome();
          }
          return;
        }
        if (ghost) {
          if (targetNode) reorderApp(appId, targetNode.dataset.app, targetNode.dataset.page, targetNode.dataset.index);
          ghost.remove(); ghost = null;
          node.classList.remove('dragging');
          document.querySelectorAll('.app-node.drop-target').forEach((n) => n.classList.remove('drop-target'));
          FRX.renderHome();
        } else if (!moved && !longFired && !editing) {
          FRX.openApp(appId);
        }
      });
      node.addEventListener('pointercancel', () => { clear(); if (ghost) ghost.remove(); ghost = null; node.classList.remove('dragging'); });
    });
    // empty space long press
    const home = $('home');
    if (home && !home._lpBound) {
      home._lpBound = true;
      let t = null;
      home.addEventListener('pointerdown', (e) => {
        if (e.target.closest('.app-node, button, input, #home-edit-panel, #dock')) return;
        t = setTimeout(() => setEditing(true), 520);
      });
      home.addEventListener('pointerup', () => clearTimeout(t));
      home.addEventListener('pointermove', () => clearTimeout(t));
    }
  }

  function reorderApp(fromId, toId, toPage, toIndex) {
    const pages = FRX.state.homePages;
    let fromPage = -1, fromIdx = -1;
    pages.forEach((p, pi) => { const ix = p.indexOf(fromId); if (ix >= 0) { fromPage = pi; fromIdx = ix; } });
    if (fromPage < 0) return;
    const tp = +toPage, ti = +toIndex;
    if (isNaN(tp) || isNaN(ti)) return;
    pages[fromPage].splice(fromIdx, 1);
    const adjusted = (fromPage === tp && fromIdx < ti) ? ti - 1 : ti;
    pages[tp].splice(Math.max(0, adjusted), 0, fromId);
    FRX.save();
    FRX.sound('tap');
  }

  /* ------------------------------ app menu ------------------------------- */
  function openAppMenu(app) {
    if (!app) return;
    const host = $('dialog-host');
    const backdrop = FRX.el('div', { class: 'dialog-backdrop' });
    const sheet = FRX.el('div', { class: 'app-menu' });
    const shortcuts = app.shortcuts || [];
    sheet.innerHTML = `
      <div class="am-head"><span class="am-ico" style="background:${app.bg}">${appIconSvg(app)}</span><div><div class="am-name">${FRX.esc(app.name)}</div><div class="am-sub">${FRX.esc(app.developer || 'FRX OS')}</div></div></div>
      <div class="am-actions">
        <button data-act="open">${iconSvg('play')}<span>開啟</span></button>
        <button data-act="info">${iconSvg('info')}<span>應用程式資訊</span></button>
        <button data-act="home">${iconSvg('star')}<span>${isOnHome(app.id) ? '從主畫面移除' : '新增至主畫面'}</span></button>
        ${app.coreApp ? '' : `<button data-act="uninstall" class="danger">${iconSvg('trash')}<span>解除安裝</span></button>`}
      </div>
      ${shortcuts.length ? `<div class="am-shortcuts"><div class="am-label">捷徑</div>${shortcuts.map((s, i) => `<button data-shortcut="${i}">${iconSvg(s.icon || 'chevron-right')}<span>${FRX.esc(s.label)}</span></button>`).join('')}</div>` : ''}
    `;
    const close = () => { backdrop.remove(); sheet.remove(); };
    backdrop.onclick = close;
    sheet.querySelectorAll('[data-act]').forEach((b) => b.addEventListener('click', async () => {
      const act = b.dataset.act;
      close();
      if (act === 'open') FRX.openApp(app.id);
      if (act === 'info') { FRX.openApp('settings', { section: 'apps' }); }
      if (act === 'home') {
        const wasOnHome = isOnHome(app.id);
        if (wasOnHome) {
          FRX.state.homePages = FRX.state.homePages.map((p) => p.filter((x) => x !== app.id));
          FRX.state.dock = FRX.state.dock.filter((x) => x !== app.id);
        } else {
          if (!FRX.state.homePages[0]) FRX.state.homePages[0] = [];
          FRX.state.homePages[0].push(app.id);
        }
        FRX.save(); FRX.renderHome();
        FRX.toast(wasOnHome ? '已從主畫面移除' : '已新增至主畫面', 'check');
      }
      if (act === 'uninstall') {
        const ok = await FRX.confirm('解除安裝 ' + app.name + '？', '應用程式資料將會被移除。', '解除安裝');
        if (ok) {
          FRX.state.installed = FRX.state.installed.filter((x) => x !== app.id);
          FRX.state.homePages = FRX.state.homePages.map((p) => p.filter((x) => x !== app.id));
          FRX.state.dock = FRX.state.dock.filter((x) => x !== app.id);
          FRX.save(); FRX.renderHome(); FRX.renderDrawer(); FRX.toast('已解除安裝 ' + app.name, 'trash');
        }
      }
    }));
    sheet.querySelectorAll('[data-shortcut]').forEach((b) => b.addEventListener('click', () => {
      const s = shortcuts[+b.dataset.shortcut]; close(); if (s && s.action) s.action();
    }));
    host.appendChild(backdrop); host.appendChild(sheet);
  }
  FRX.openAppMenu = openAppMenu;

  function isOnHome(id) { return FRX.state.homePages.some((p) => p.includes(id)) || FRX.state.dock.includes(id); }

  /* ------------------------------ edit mode ------------------------------ */
  function setEditing(v) {
    editing = v;
    FRX.sound('tap');
    FRX.renderHome();
  }
  FRX.setEditing = setEditing;

  function renderEditPanel() {
    const st = FRX.state;
    const host = $('hep-wallpapers');
    if (host) {
      host.innerHTML = FRX.WALLPAPERS.map((w) => `<button class="hep-wallpaper ${st.wallpaper === w.id ? 'active' : ''}" data-wp="${w.id}" title="${w.name}" style="background:${w.css}"></button>`).join('');
      host.querySelectorAll('[data-wp]').forEach((b) => b.addEventListener('click', () => {
        st.wallpaper = b.dataset.wp; FRX.applyTheme(); FRX.save(); renderEditPanel();
      }));
    }
    document.querySelectorAll('.hep-shapes [data-shape]').forEach((b) => {
      b.classList.toggle('active', st.iconShape === b.dataset.shape);
      b.onclick = () => { st.iconShape = b.dataset.shape; FRX.applyTheme(); FRX.save(); renderEditPanel(); };
    });
    document.querySelectorAll('.hep-shapes [data-grid]').forEach((b) => {
      b.classList.toggle('active', String(st.gridCols) === b.dataset.grid);
      b.onclick = () => { st.gridCols = +b.dataset.grid; FRX.save(); FRX.renderHome(); };
    });
    const wt = $('hep-widget-toggle');
    if (wt) wt.onclick = () => { st.homeWidgetVisible = !st.homeWidgetVisible; FRX.save(); FRX.renderHome(); };
    const reset = $('hep-reset');
    if (reset) reset.onclick = async () => {
      if (await FRX.confirm('重設桌面排版？', '應用程式圖示將恢復預設排列。', '重設')) {
        st.homePages = FRX.clone(FRX.DEFAULT_STATE.homePages);
        st.dock = FRX.clone(FRX.DEFAULT_STATE.dock);
        st.gridCols = 4; st.iconShape = '28%';
        FRX.applyTheme(); FRX.save(); FRX.renderHome();
      }
    };
  }
  document.addEventListener('click', (e) => {
    if (e.target.closest('#home-edit-done')) setEditing(false);
  });

  /* ------------------------------ page swipe ----------------------------- */
  (function () {
    const host = $('home-pages');
    if (!host) return;
    let x0 = null, y0 = null;
    host.addEventListener('pointerdown', (e) => { x0 = e.clientX; y0 = e.clientY; });
    host.addEventListener('pointerup', (e) => {
      if (x0 === null) return;
      const dx = e.clientX - x0, dy = e.clientY - y0;
      x0 = null;
      if (Math.abs(dx) > 46 && Math.abs(dx) > Math.abs(dy) && !editing) {
        const count = (FRX.state.homePages || []).length || 1;
        homePage = Math.max(0, Math.min(count - 1, homePage + (dx < 0 ? 1 : -1)));
        FRX.sound('tap');
        FRX.renderHome();
      }
    });
  })();

  /* ------------------------------ APP DRAWER ----------------------------- */
  let drawerCat = '全部';
  const CATS = ['全部', '通訊', '系統', '影音', '生產力', '生活', '娛樂'];
  FRX.renderDrawer = function () {
    const cats = $('drawer-cats');
    if (cats) {
      const used = new Set(FRX.state.installed.map((id) => FRX.getApp(id)).filter(Boolean).map((a) => a.category));
      cats.innerHTML = CATS.filter((c) => c === '全部' || used.has(c)).map((c) => `<button class="drawer-cat ${drawerCat === c ? 'active' : ''}" data-cat="${c}">${c}</button>`).join('');
      cats.querySelectorAll('[data-cat]').forEach((b) => b.addEventListener('click', () => { drawerCat = b.dataset.cat; FRX.renderDrawer(); }));
    }
    const grid = $('drawer-grid');
    if (!grid) return;
    const q = (($('drawer-search-input') && $('drawer-search-input').value) || '').trim().toLowerCase();
    let list = FRX.state.installed.map((id) => FRX.getApp(id)).filter(Boolean);
    if (drawerCat !== '全部') list = list.filter((a) => a.category === drawerCat);
    if (q) list = list.filter((a) => (a.name + ' ' + a.id + ' ' + (a.keywords || '')).toLowerCase().includes(q));
    list.sort((a, b) => a.name.localeCompare(b.name, 'zh-Hant'));
    if (!list.length) { grid.innerHTML = `<div class="drawer-empty">找不到應用程式</div>`; return; }
    let html = '', last = '';
    list.forEach((a) => {
      const first = a.name[0].toUpperCase();
      if (!q && first !== last) { html += `<div class="drawer-section">${FRX.esc(first)}</div>`; last = first; }
      html += `<button class="app-node" data-app="${a.id}">
        <span class="icon-wrap" data-pattern="${patternFor(a)}" style="background:${a.bg}">${appIconSvg(a)}</span>
        <span class="label">${FRX.esc(a.name)}</span></button>`;
    });
    grid.innerHTML = html;
    grid.querySelectorAll('.app-node').forEach((n) => {
      let t = null;
      n.addEventListener('pointerdown', () => {
        n._lpFired = false;
        t = setTimeout(() => {
          n._lpFired = true;
          const app = FRX.getApp(n.dataset.app);
          if (app) openAppMenu(app);
        }, 520);
      });
      n.addEventListener('pointerup', () => {
        clearTimeout(t);
        if (!n._lpFired) FRX.openApp(n.dataset.app);
        n._lpFired = false;
      });
      n.addEventListener('pointerleave', () => clearTimeout(t));
      n.addEventListener('pointercancel', () => clearTimeout(t));
    });
  };
  const search = $('drawer-search-input');
  if (search) search.addEventListener('input', () => FRX.renderDrawer());

  FRX.openDrawer = function () {
    const d = $('app-drawer');
    if (!d) return;
    d.classList.remove('closed');
    FRX.sound('tap');
    drawOpen = true;
  };
  FRX.closeDrawer = function () {
    const d = $('app-drawer');
    if (!d) return;
    d.classList.add('closed');
    drawOpen = false;
  };
  let drawOpen = false;
  document.addEventListener('click', (e) => {
    if (e.target.closest('#drawer-grabber')) { FRX.closeDrawer(); return; }
  });
  // swipe up from home bottom opens drawer; swipe down closes
  (function () {
    const home = $('home');
    const drawer = $('app-drawer');
    let y0 = null, x0 = null;
    home.addEventListener('pointerdown', (e) => { if (e.target.closest('.app-node, button, input, #home-edit-panel')) return; y0 = e.clientY; x0 = e.clientX; });
    home.addEventListener('pointerup', (e) => {
      if (y0 === null) return;
      const dy = e.clientY - y0, dx = Math.abs(e.clientX - x0);
      y0 = null;
      if (dy < -70 && dx < 60) FRX.openDrawer();
      else if (dy > 70 && dx < 70 && !editing) FRX.toggleShade(true);
    });
    drawer.addEventListener('pointerdown', (e) => { if (e.target.closest('.app-node, input, button')) return; y0 = e.clientY; });
    drawer.addEventListener('pointerup', (e) => {
      if (y0 === null) return;
      const dy = e.clientY - y0; y0 = null;
      if (dy > 60) FRX.closeDrawer();
    });
  })();
})();
