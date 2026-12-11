// CRUMB & CROWN — screenshot capture via Chrome DevTools Protocol, using
// only Node's built-in WebSocket (no npm deps). Loads each staged state
// (?stage=cover|aim|proof|rush) in a 1024x640 viewport, waits for the frozen
// frame to settle, and saves a PNG. Reports page errors; exits non-zero on any.
import { writeFileSync } from 'node:fs';

const CHROME = `${process.env.HOME}/.cache/ms-playwright/chromium-1148/chrome-linux/chrome`;
const PORT = Number(process.env.GAME_PORT || 8080);
const DEBUG_PORT = 9333;
const OUT = process.env.OUT_DIR || 'screenshots';

const stages = [
  ['cover', '01-cover.png'],
  ['aim', '02-aim.png'],
  ['proof', '03-proof.png'],
  ['rush', '04-rush.png'],
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function httpJson(path) {
  const res = await fetch(`http://127.0.0.1:${DEBUG_PORT}${path}`);
  if (!res.ok) throw new Error(`CDP http ${res.status} for ${path}`);
  return res.json();
}

async function main() {
  // Find the page target.
  let targets;
  for (let i = 0; i < 30; i++) {
    try { targets = await httpJson('/json'); break; } catch { await sleep(500); }
  }
  const page = targets.find((t) => t.type === 'page');
  if (!page) throw new Error('no page target found');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
  let id = 0;
  const pending = new Map();
  const errors = [];
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message));
      else resolve(msg.result);
    }
    if (msg.method === 'Runtime.exceptionThrown') {
      errors.push(`exception: ${msg.params.exceptionDetails.text} ${msg.params.exceptionDetails.exception?.description || ''}`);
    }
    if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
      errors.push(`console: ${msg.params.args.map((a) => a.value ?? a.description ?? '').join(' ')}`);
    }
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const mid = ++id;
    pending.set(mid, { resolve, reject });
    ws.send(JSON.stringify({ id: mid, method, params }));
  });

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1024, height: 640, deviceScaleFactor: 1, mobile: false });

  const report = {};
  for (const [stage, file] of stages) {
    await send('Page.navigate', { url: `http://127.0.0.1:${PORT}/?stage=${stage}` });
    await sleep(1800);
    const state = await send('Runtime.evaluate', { expression: `JSON.stringify(window.__crumb || null)`, returnByValue: true });
    const shot = await send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(`${OUT}/${file}`, Buffer.from(shot.data, 'base64'));
    const st = JSON.parse(state.result.value || 'null');
    report[file] = st;
    console.log(`SHOT ${file}:`, JSON.stringify(st));
  }
  writeFileSync('dev/shots.json', JSON.stringify({ shots: report, at: new Date().toISOString() }, null, 2) + '\n');
  ws.close();
  if (errors.length) {
    console.error('PAGE ERRORS:\n' + errors.join('\n'));
    process.exit(1);
  }
  console.log('capture: OK');
}

main().catch((e) => { console.error(e); process.exit(1); });
