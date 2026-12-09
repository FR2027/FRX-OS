/* FRX OS · entry point */
(function () {
  const FRX = window.FRX;
  FRX.init();
  hydrateIcons(document);
  FRX.boot.showBootloader();
  try {
    const auto = sessionStorage.getItem('FRX_AUTOBOOT');
    if (auto) {
      sessionStorage.removeItem('FRX_AUTOBOOT');
      setTimeout(() => FRX.boot.start(auto), 350);
    }
  } catch (e) {}
  document.addEventListener('visibilitychange', () => { if (!document.hidden) hydrateIcons(document); });
})();
