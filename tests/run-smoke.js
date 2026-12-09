/* FRX OS smoke test runner: boots the OS headlessly in Chrome and reports results. */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const CANDIDATES = [
  process.env.CHROME,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
].filter(Boolean);
const chrome = CANDIDATES.find((p) => fs.existsSync(p));
if (!chrome) {
  console.error('找不到 Chrome / Edge。請設定 CHROME 環境變數。');
  process.exit(2);
}

const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const driver = fs.readFileSync(path.join(__dirname, 'smoke.html'), 'utf8');
const tmp = path.join(ROOT, '.smoke.html');
fs.writeFileSync(tmp, html.replace('</body>', driver + '\n</body>'), 'utf8');

const url = 'file:///' + tmp.replace(/\\/g, '/').replace(/ /g, '%20');
let out = '';
try {
  out = execFileSync(chrome, [
    '--headless=new', '--disable-gpu', '--no-sandbox', '--allow-file-access-from-files',
    '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream',
    '--virtual-time-budget=28000', '--dump-dom', url
  ], { encoding: 'utf8', maxBuffer: 128 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] });
} finally {
  try { fs.unlinkSync(tmp); } catch (e) {}
}

const tests = [...out.matchAll(/<div class="__test">([^<]+)<\/div>/g)].map((m) => m[1]);
console.log(tests.join('\n'));
const fin = out.match(/<div id="__final">([^<]+)<\/div>/);
console.log(fin ? fin[1] : '\nNO FINAL MARKER');
if (!fin || /failed=[1-9]/.test(fin[1])) process.exit(1);
