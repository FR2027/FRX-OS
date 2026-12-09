/* FRX OS · boot: bootloader, recovery, verbose terminal, splash sequence */
(function () {
  const FRX = window.FRX;
  const Boot = (FRX.boot = {});
  Boot.pace = FRX.state.bootPace || 'realistic';
  let skipResolve = null;

  const $ = (id) => document.getElementById(id);
  const STAGES = ['stage-bootloader', 'stage-recovery', 'stage-verbose', 'stage-blackout', 'stage-splash', 'stage-setup'];
  function showStage(id) {
    STAGES.forEach((s) => { const el = $(s); if (el) el.classList.toggle('hidden', s !== id); });
  }
  function hideStages() { STAGES.forEach((s) => { const el = $(s); if (el) el.classList.add('hidden'); }); }

  function wait(ms, skippable) {
    return new Promise((resolve) => {
      let t = setTimeout(done, ms);
      function done() { clearTimeout(t); if (skipResolve === done) skipResolve = null; resolve(); }
      if (skippable) skipResolve = done;
    });
  }
  Boot.skip = function () {
    if (skipResolve) { const r = skipResolve; skipResolve = null; r(); }
    if (Boot._termSkip) { const f = Boot._termSkip; Boot._termSkip = null; f(); }
  };
  document.addEventListener('click', (e) => { if (e.target.closest('#verbose-skip')) Boot.skip(); });
  Boot.showStage = showStage;
  Boot.hideStages = hideStages;

  /* ------------------------------ bootloader ----------------------------- */
  Boot.showBootloader = function () {
    hideStages();
    showStage('stage-bootloader');
    Boot.renderBootloader();
    const badge = $('boot-net-badge');
    if (badge) badge.textContent = navigator.onLine ? 'ONLINE READY' : 'OFFLINE READY';
    const vault = $('boot-vault-state');
    if (vault) vault.textContent = FRX.hasSave() ? 'SAVED STATE FOUND' : 'EMPTY · NEW DEVICE';
  };

  Boot.renderBootloader = function () {
    const menu = $('boot-menu');
    if (!menu) return;
    const saved = FRX.hasSave();
    const summary = FRX.savedSummary();
    const paceBtn = $('boot-pace');
    if (paceBtn) paceBtn.textContent = 'BOOT: ' + (Boot.pace === 'fast' ? 'FAST (~8s)' : 'REALISTIC (~55s)');
    const when = summary && summary.at ? new Date(summary.at).toLocaleString('zh-TW', { hour12: false }) : null;

    menu.innerHTML = `
      <div class="boot-menu-label"><span>啟動器選單 · 選擇啟動方式</span><span style="color:#4fc3f7">FRX OS 16</span></div>
      <button class="boot-entry primary" data-boot="continue" ${saved ? '' : 'disabled'}>
        <span class="be-ico">${iconSvg('play')}</span>
        <span class="be-main"><span class="be-title">繼續使用已儲存的裝置</span>
        <span class="be-sub">${saved ? `${FRX.esc(summary.device)} · ${FRX.esc(summary.owner)} · 上次開機 ${when || '未知'}` : '尚無存檔，請建立新裝置'}</span></span>
        <span class="be-badge">${saved ? 'NVRAM OK' : 'NO DATA'}</span>
      </button>
      <button class="boot-entry" data-boot="fresh">
        <span class="be-ico">${iconSvg('plus')}</span>
        <span class="be-main"><span class="be-title">建立新裝置</span>
        <span class="be-sub">全新安裝 · 初始設定精靈 · 不載入既有資料</span></span>
        <span class="be-badge">FRESH</span>
      </button>
      <button class="boot-entry" data-boot="recovery">
        <span class="be-ico">${iconSvg('terminal')}</span>
        <span class="be-main"><span class="be-title">Recovery 模式</span>
        <span class="be-sub">A/B 槽位 · 驗證 · 清除資料</span></span>
        <span class="be-badge">AVB GREEN</span>
      </button>
      ${saved ? `<button class="boot-entry danger" data-boot="wipe">
        <span class="be-ico">${iconSvg('trash')}</span>
        <span class="be-main"><span class="be-title">清除存檔並重新開始</span>
        <span class="be-sub">刪除 NVRAM 與 IndexedDB 媒體資料</span></span>
        <span class="be-badge">RESET</span>
      </button>` : ''}
    `;
    menu.querySelectorAll('[data-boot]').forEach((btn) => {
      btn.addEventListener('click', () => {
        FRX.sound('tap');
        const mode = btn.dataset.boot;
        if (mode === 'recovery') Boot.showRecovery();
        else if (mode === 'wipe') Boot.confirmWipe();
        else Boot.start(mode);
      });
    });
    if (paceBtn) paceBtn.onclick = () => {
      Boot.pace = Boot.pace === 'fast' ? 'realistic' : 'fast';
      Boot.paceTouched = true;
      FRX.state.bootPace = Boot.pace;
      FRX.save();
      Boot.renderBootloader();
      FRX.sound('tap');
    };
  };

  Boot.confirmWipe = async function () {
    const ok = await FRX.confirm('清除所有資料？', '這會刪除 FRX OS 的所有存檔、設定、照片與媒體資料，且無法復原。', '清除資料');
    if (ok) {
      FRX.resetState();
      Boot.showBootloader();
      FRX.toast('已清除所有資料', 'check');
    }
  };

  /* ------------------------------ recovery ------------------------------- */
  Boot.showRecovery = function () {
    showStage('stage-recovery');
    const out = $('rec-console');
    if (out) out.textContent = '-- FRX Recovery Ready.\n-- Slot: _a · AVB 2.0 GREEN · dm-verity enforcing';
  };
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-rec]');
    if (!b) return;
    const out = $('rec-console');
    const log = (t) => { if (out) out.textContent += '\n' + t; if (out) out.scrollTop = out.scrollHeight; };
    const cmd = b.dataset.rec;
    if (cmd === 'back') { Boot.showBootloader(); return; }
    if (cmd === 'slot') {
      const slot = $('boot-slot');
      const cur = slot && slot.textContent === '_b' ? '_a' : '_b';
      if (slot) slot.textContent = cur;
      log('[SLOT] active slot switched to ' + cur + ' (bootctl set-default)');
      FRX.sound('tap');
    } else if (cmd === 'verify') {
      log('[VERIFY] checking offline cache ...');
      await FRX.wait(400);
      log('[  OK  ] service worker cache: FRX_OS_SHELL');
      await FRX.wait(350);
      log('[  OK  ] localStorage NVRAM: ' + (FRX.hasSave() ? 'valid JSON snapshot' : 'empty'));
      await FRX.wait(350);
      log('[  OK  ] IndexedDB media vault: reachable');
      await FRX.wait(350);
      log('[  OK  ] AVB 2.0 vbmeta: GREEN (no verification errors)');
      await FRX.wait(300);
      log('[ DONE ] all checks passed');
    } else if (cmd === 'wipe') {
      const ok = await FRX.confirm('恢復原廠設定？', '所有使用者資料、設定與媒體檔案將被永久刪除。', '清除資料');
      if (ok) { log('[WIPE] erasing userdata ...'); FRX.resetState(); await FRX.wait(600); log('[WIPE] done. Rebooting bootloader.'); await FRX.wait(500); Boot.showBootloader(); }
    }
  });

  /* ------------------------------ verbose terminal ----------------------- */
  const PHASES = [
    'UEFI HANDOFF · FRX-OPENCORE ACPI/DTB',
    'LINUX 6.12.18-FRX-GKI · EARLY BOOT',
    'FRX-DARWIN-GKI PKG_FETCH & DOWNLOAD',
    'VERITY / DECOMPRESS / ART PREP',
    'ANDROID INIT · ZYGOTE · SYSTEMSERVER'
  ];
  const KERNEL_LINES = [
    'Linux version 6.12.18-FRX-GKI (buildbot@frx) #1 SMP PREEMPT_DYNAMIC',
    'Machine model: FRX One Ultra (frx-one-ultra)',
    'EFI: EFI v2.10 by FRX OpenCore',
    'ACPI: RSDP 0x000000007F5E0000 00024 (v02 FRX   )',
    'psci: probing for conduit method from ACPI',
    'smp: Brought up 8 CPUs',
    'CPU0: Cortex-A720 · CPU4: Cortex-A520 · big.LITTLE topology verified',
    'Memory: 15.6 GiB available',
    'frx_nvram: mapped 8 MiB persistent region',
    'block: mmc0: SDHCI controller on fe2b0000.mmc [fe2b0000.mmc] using ADMA',
    'ufs: ufshcd: UFS 4.0 512GB · HS-GEAR4',
    'dm-verity: verified boot enabled (AVB 2.0)',
    'frx_fingerprint: optical sensor probe OK',
    'frx_charge: dual-cell 5000mAh fuel gauge OK',
    'display: panel FRX-AMOLED 1080x2400 120Hz',
    'touchsensor: FRX Touch 2400 · multitouch 10',
    'cam0: imx890 50MP main sensor online',
    'cam1: ultrawide 12MP · cam2: tele 3.5x online',
    'wlan: qca-wifi6: firmware loaded',
    'btusb: Broadcom BCM4389 (5.4)',
    'audio: frx-codec: SoundWire 1.2 master online',
    'EXT4-fs (dm-52): mounted filesystem with ordered data mode',
    'init: starting first stage (/system/bin/init)',
    '[  OK  ] Mounted /system_root, /vendor, /product',
    '[  OK  ] Verified dm-verity root hash',
    '[  OK  ] Started ueventd',
    '[  OK  ] Started watchdogd',
    '[  OK  ] Started logd',
    '[  OK  ] Started servicemanager',
    '[  OK  ] Started hwservicemanager',
    '[  OK  ] Started vndservicemanager',
    '[  OK  ] Loaded SELinux policy (enforcing)',
    '[  OK  ] Mounted APEX packages',
    '[  OK  ] Started apexd',
    '[  OK  ] Started Zygote (pre-fork)',
    '[  OK  ] Started SurfaceFlinger',
    '[  OK  ] Started adbd (offline)',
    '[  OK  ] Started netd',
    '[  OK  ] Started Android Runtime (ART)',
    '[  OK  ] Started SystemServer',
    'system_server: Entered the Android system server!',
    'ActivityManager: Memory class: 768',
    'PackageManager: Scanning system packages ...',
    'WindowManager: Display 0: 1080x2400 120Hz',
    'InputManager: Touch device registered',
    'Launcher: FRX Launcher starting',
    'SystemUI: StatusBar started',
    'BootReceiver: boot completed in 19.842s'
  ];
  const PKG_NAMES = ['boot.img', 'vendor_boot.img', 'dtbo.img', 'system.img.zst', 'system_ext.img.zst', 'product.img.zst', 'vendor.img.zst', 'vendor_dlkm.img.zst', 'odm.img.zst', 'apex/com.android.runtime.apex', 'apex/com.android.art.apex', 'apex/com.android.tethering.apex', 'frx-services.apex', 'frx-ui.apex', 'frx-camera.apex', 'frx-audio-hal.apex', 'vbmeta.img', 'vbmeta_system.img', 'super_empty.img', 'frx-launcher.apk', 'systemui.apk', 'settings.apk', 'media-provider.apk', 'frx-gallery.apk', 'frx-browser.apk', 'frx-store.apk'];
  const CHECKS = ['sha256', 'sha512', 'avb-vbmeta', 'gki-kmi', 'selinux-context', 'apex-payload', 'dm-verity-hash'];
  const hex = (n) => Array.from({ length: n }, () => '0123456789abcdef'[Math.floor(Math.random() * 16)]).join('');

  let logEl, barEl, pctEl, elapsedEl, phaseEl;
  let startT = 0, totalMs = 0, lines = 0, raf = null, timer = null;

  function line(html) {
    const d = document.createElement('div');
    d.className = 'verbose-line';
    d.innerHTML = html;
    logEl.appendChild(d);
    lines++;
    while (logEl.children.length > 140) logEl.firstChild.remove();
  }
  function ts(t) {
    const s = t / 1000;
    return `<span class="t">[${s.toFixed(6).padStart(12, ' ')}]</span> `;
  }

  function kernelLine(t) {
    const msg = KERNEL_LINES[Math.floor(Math.random() * KERNEL_LINES.length)];
    line(ts(t) + `<span class="ok">${msg}</span>`);
  }
  function okLine(msg) {
    line(`<span class="ok">[  <span class="hl">OK</span>  ]</span> <span class="dim">${msg}</span>`);
  }
  function pkgLine(ratio) {
    const p = PKG_NAMES[Math.min(PKG_NAMES.length - 1, Math.floor(ratio * PKG_NAMES.length))];
    const size = (Math.random() * 180 + 24).toFixed(1);
    const done = Math.min(+size, +(size * (0.4 + Math.random() * 0.6)).toFixed(1));
    const pct = Math.round(done / size * 100);
    const speed = (18 + Math.random() * 52).toFixed(1);
    line(`<span class="dim">[ FETCH ]</span> ${p} <span class="hl">${done}/${size} MB</span> ${pct}% <span class="dim">${speed} MB/s · mirrors: frx-mirror-${Math.floor(Math.random() * 4) + 1}</span>`);
  }
  function checkLine() {
    line(`<span class="ok">[  <span class="hl">OK</span>  ]</span> <span class="dim">${CHECKS[Math.floor(Math.random() * CHECKS.length)]}</span> ${hex(16)} <span class="dim">verified</span>`);
  }
  function bootBurst(ratio) {
    const r = Math.random();
    if (ratio < 0.06) {
      if (r < 0.55) line(`<span class="dim">FRX-OPENCORE</span> UEFI handoff → kernel @ 0x80080000 <span class="dim">dtb 0x81f00000</span>`);
      else if (r < 0.8) kernelLine(ratio * 4000);
      else okLine('ACPI tables parsed · PSCI conduit SMC');
    } else if (ratio < 0.28) {
      if (r < 0.62) kernelLine(ratio * 16000);
      else if (r < 0.88) okLine(['block device init', 'mmc controller online', 'panel probe', 'touch probe', 'regulator init', 'pinctrl mapped'][Math.floor(Math.random() * 6)]);
      else line(`<span class="dim">[DRM]</span> frx-drm: [drm] Initialized frxdisp 1.0.0`);
    } else if (ratio < 0.62) {
      if (r < 0.68) pkgLine(ratio);
      else if (r < 0.84) checkLine();
      else line(`<span class="dim">[DOWNLOAD]</span> ${(Math.random() * 900 + 200).toFixed(1)} MB/s · total <span class="hl">${((ratio - 0.28) * 120).toFixed(1)} GB</span> · ETA ${Math.max(0, Math.round((0.62 - ratio) * 80))}s`);
    } else if (ratio < 0.78) {
      if (r < 0.5) line(`<span class="dim">[DECOMP]</span> zstd -d ${PKG_NAMES[Math.floor(Math.random() * 8)]} → ${(Math.random() * 500 + 200).toFixed(0)} MB`);
      else if (r < 0.75) checkLine();
      else okLine('super partition metadata rebuilt (A/B)');
    } else {
      if (r < 0.5) okLine(['Started apexd', 'Started Zygote', 'Started SurfaceFlinger', 'Started SystemServer', 'Started netd', 'Started adbd'][Math.floor(Math.random() * 6)]);
      else if (r < 0.75) line(`<span class="dim">[ART]</span> dex2oat AOT compile ${Math.floor(Math.random() * 40 + 2)} ms · ${Math.floor(Math.random() * 300)} classes`);
      else kernelLine(ratio * 19000);
    }
  }

  Boot.runTerminal = function (durationMs) {
    return new Promise((resolve) => {
      logEl = $('verbose-log'); barEl = $('verbose-bar-fill'); pctEl = $('verbose-pct'); elapsedEl = $('verbose-elapsed'); phaseEl = $('verbose-phase');
      logEl.innerHTML = '';
      totalMs = durationMs;
      startT = performance.now();
      lines = 0;
      let timer = null;
      const finish = () => { clearTimeout(timer); Boot._termSkip = null; resolve(); };
      Boot._termSkip = finish;
      const burst = () => {
        const now = performance.now();
        const ratio = Math.min(1, (now - startT) / totalMs);
        const n = 1 + Math.floor(Math.random() * 4) + (ratio < 0.15 ? 2 : 0);
        for (let i = 0; i < n; i++) bootBurst(ratio);
        if (Math.random() < 0.3) kernelLine(ratio * 20000);
        const pct = Math.round(ratio * 100);
        if (barEl) barEl.style.width = pct + '%';
        if (pctEl) pctEl.textContent = pct + '%';
        if (elapsedEl) elapsedEl.textContent = ((now - startT) / 1000).toFixed(1) + 's / ' + (totalMs / 1000).toFixed(1) + 's';
        if (phaseEl) phaseEl.textContent = PHASES[Math.min(PHASES.length - 1, Math.floor(ratio * PHASES.length))];
        if (ratio >= 1) { finish(); return; }
        timer = setTimeout(burst, 40 + Math.random() * 100);
      };
      burst();
    });
  };

  Boot.terminalDuration = function () { return Boot.pace === 'fast' ? 3200 : 32000; };

  Boot.runSplash = async function () {
    showStage('stage-splash');
    const pFrx = $('splash-frx'), pAnd = $('splash-android'), pLoad = $('splash-loading');
    pFrx.classList.remove('hidden'); pAnd.classList.add('hidden'); pLoad.classList.add('hidden');
    const fast = Boot.pace === 'fast';
    await wait(fast ? 900 : 5000, true);
    pFrx.classList.add('hidden'); pAnd.classList.remove('hidden');
    await wait(fast ? 750 : 3800, true);
    pAnd.classList.add('hidden'); pLoad.classList.remove('hidden');
    const fill = $('splash-bar-fill'), pct = $('splash-pct'), sub = $('splash-substatus');
    const steps = [
      'Initializing ART & SystemServer…',
      'Starting services: package manager…',
      'Mounting data & metadata encryption…',
      'Starting FRX Launcher & SystemUI…',
      'Restoring user session…'
    ];
    const dur = fast ? 1200 : 7600;
    const t0 = performance.now();
    await new Promise((res) => {
      const iv = setInterval(() => {
        const r = Math.min(1, (performance.now() - t0) / dur);
        if (fill) fill.style.width = Math.round(r * 100) + '%';
        if (pct) pct.textContent = Math.round(r * 100) + '%';
        if (sub) sub.textContent = steps[Math.min(steps.length - 1, Math.floor(r * steps.length))];
        if (r >= 1) { clearInterval(iv); res(); }
      }, 90);
    });
  };

  Boot.runBlackout = async function (ms) {
    showStage('stage-blackout');
    await wait(ms, true);
  };

  Boot.start = async function (mode) {
    FRX.sound('boot');
    const chosenPace = Boot.pace;
    if (mode !== 'fresh') FRX.loadState();
    else FRX.state = FRX.clone(FRX.DEFAULT_STATE);
    Boot.pace = Boot.paceTouched ? chosenPace : (FRX.state.bootPace || chosenPace || 'realistic');

    showStage('stage-verbose');
    await Boot.runTerminal(Boot.terminalDuration());
    await Boot.runBlackout(Boot.pace === 'fast' ? 260 : 1200);
    await Boot.runSplash();
    await Boot.runBlackout(Boot.pace === 'fast' ? 300 : 1400);
    hideStages();
    Boot.finish(mode);
  };

  Boot.finish = function (mode) {
    FRX.mountOS(mode === 'fresh' || !FRX.state.onboarded);
  };

  Boot.reboot = async function (toBootloader) {
    FRX.sound('power');
    const veil = $('boot-veil');
    if (veil) {
      veil.classList.remove('hidden');
      veil.style.opacity = '0';
      veil.style.transition = 'opacity .4s';
      requestAnimationFrame(() => { veil.style.opacity = '1'; });
    }
    await FRX.wait(500);
    if (toBootloader) {
      Boot.showBootloader();
      if (veil) veil.classList.add('hidden');
    } else {
      location.reload();
    }
  };
  Boot.restart = function () {
    try { sessionStorage.setItem('FRX_AUTOBOOT', 'continue'); } catch (e) {}
    FRX.sound('power');
    setTimeout(() => location.reload(), 320);
  };
  Boot.powerOff = async function () {
    FRX.sound('power');
    const veil = $('boot-veil');
    if (veil) {
      veil.classList.remove('hidden');
      veil.style.opacity = '0';
      veil.style.transition = 'opacity .4s';
      requestAnimationFrame(() => { veil.style.opacity = '1'; });
      veil.innerHTML = '<div style="color:#4a5560;font-family:var(--mono);font-size:11px;display:flex;flex-direction:column;gap:18px;align-items:center;justify-content:center;height:100%"><span>正在關機…</span><button id="power-on-btn" style="margin-top:10px;width:64px;height:64px;border-radius:50%;border:1px solid #2a3440;display:flex;align-items:center;justify-content:center;color:#8a97a4">' + iconSvg('power') + '</button><span style="font-size:9px">點擊電源鍵重新開機</span></div>';
      setTimeout(() => {
        const btn = document.getElementById('power-on-btn');
        if (btn) btn.onclick = () => { veil.classList.add('hidden'); veil.innerHTML = ''; Boot.showBootloader(); };
      }, 600);
    }
  };
})();
