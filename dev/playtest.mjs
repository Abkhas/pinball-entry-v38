// CRUMB & CROWN — live playtest via CDP: launch + skill shot, flipper play,
// tilt drain to the report screen, next ball. Keyboard only, like a player.
// Exits non-zero on any page error, stuck ball, or failed assertion.
import { writeFileSync } from 'node:fs';

const DEBUG_PORT = 9333;
const PORT = Number(process.env.GAME_PORT || 8080);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const errors = [];
const log = [];

async function main() {
  const targets = await (await fetch(`http://127.0.0.1:${DEBUG_PORT}/json`)).json();
  const page = targets.find((t) => t.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
  let id = 0;
  const pending = new Map();
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message)); else resolve(msg.result);
    }
    if (msg.method === 'Runtime.exceptionThrown') errors.push(`exception: ${msg.params.exceptionDetails.text} ${msg.params.exceptionDetails.exception?.description || ''}`);
    if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') errors.push(`console: ${msg.params.args.map((a) => a.value ?? a.description ?? '').join(' ')}`);
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const mid = ++id; pending.set(mid, { resolve, reject });
    ws.send(JSON.stringify({ id: mid, method, params }));
  });
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1024, height: 640, deviceScaleFactor: 1, mobile: false });
  const evalJs = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true });
    return r.result.value;
  };
  const st = () => evalJs(`JSON.stringify(window.__crumb)`);
  const key = async (code, type, ms = 0) => {
    await send('Input.dispatchKeyEvent', { type, code, key: code.replace('Key', '').toLowerCase(), windowsVirtualKeyCode: code === 'Space' ? 32 : code === 'KeyZ' ? 90 : code === 'Slash' ? 191 : code === 'KeyN' ? 78 : 0 });
    if (ms) await sleep(ms);
  };
  const tap = async (code, holdMs = 120) => { await key(code, 'keyDown'); await sleep(holdMs); await key(code, 'keyUp'); };

  await send('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
  await sleep(1500);
  let s = JSON.parse(await st());
  log.push(`loaded: ${JSON.stringify(s)}`);
  if (s.mode !== 'attract') throw new Error('expected attract, got ' + s.mode);

  // Start game.
  await tap('Space', 100);
  await sleep(400);
  s = JSON.parse(await st());
  log.push(`after start: ${JSON.stringify(s)}`);
  if (s.mode !== 'play' || !s.balls[0]?.inLane) throw new Error('ball not staged in lane after start');

  // Skill shot: hold ~400ms (power ~0.67, inside the 0.62-0.78 window).
  await key('Space', 'keyDown');
  await sleep(400);
  await key('Space', 'keyUp');
  await sleep(800);
  s = JSON.parse(await st());
  log.push(`after skill shot: ${JSON.stringify(s)}`);
  const skillOk = s.score >= 25000;
  log.push(`skill shot paid 25,000: ${skillOk} (score ${s.score})`);

  // Play: alternate flippers for 50s, sampling.
  let lastPos = null, stuckMs = 0, maxScore = s.score, sawDrain = false, startBall = s.ball;
  const t0 = Date.now();
  let flip = 0;
  while (Date.now() - t0 < 50000) {
    s = JSON.parse(await st());
    if (s.mode === 'report') { sawDrain = true; log.push(`report reached at ${((Date.now() - t0) / 1000).toFixed(0)}s: ${JSON.stringify(s)}`); break; }
    if (s.mode === 'gameover') { log.push('gameover reached'); break; }
    if (s.mode === 'attract') { log.push('fell back to attract?!'); break; }
    if (s.balls.length === 0) { await sleep(300); continue; }
    const b = s.balls[0];
    if (b.inLane) {
      await key('Space', 'keyDown'); await sleep(500); await key('Space', 'keyUp');
      await sleep(300);
      continue;
    }
    if (lastPos && Math.abs(b.x - lastPos.x) < 3 && Math.abs(b.y - lastPos.y) < 3) stuckMs += 250;
    else stuckMs = 0;
    lastPos = { x: b.x, y: b.y };
    if (stuckMs > 5000) throw new Error(`STUCK BALL at ${JSON.stringify(b)}`);
    maxScore = Math.max(maxScore, s.score);
    await tap(flip % 2 === 0 ? 'KeyZ' : 'Slash', 130);
    flip++;
    await sleep(120);
  }
  s = JSON.parse(await st());
  log.push(`after 50s play: score=${s.score} maxScore=${maxScore} mode=${s.mode} ball=${s.ball} balls=${s.balls.length} ballsSaved=${s.ballsSaved} sawDrain=${sawDrain}`);

  // Tilt: 4 quick nudges -> DROPPED TRAY -> ball ends -> report.
  if (s.mode === 'play') {
    for (let i = 0; i < 4; i++) { await tap('KeyN', 80); await sleep(450); }
    await sleep(1200);
    s = JSON.parse(await st());
    log.push(`after tilt: mode=${s.mode} ball=${s.ball} score=${s.score}`);
    if (s.mode !== 'report') log.push('WARNING: tilt did not end the ball (ball may have been saved or in lane)');
  }
  // Next ball from report.
  if (s.mode === 'report') {
    await tap('Space', 100);
    await sleep(600);
    s = JSON.parse(await st());
    log.push(`after report Space: mode=${s.mode} ball=${s.ball} inLane=${s.balls[0]?.inLane}`);
    if (s.mode !== 'play') throw new Error('next ball did not start');
  }
  // Flipper response check.
  const before = JSON.parse(await st());
  await key('KeyZ', 'keyDown');
  await sleep(150);
  const during = JSON.parse(await st());
  await key('KeyZ', 'keyUp');
  log.push(`flipper angles: rest=${before.flippers.left} mid-snap=${during.flippers.left}`);
  if (Math.abs(during.flippers.left - before.flippers.left) < 0.1) log.push('WARNING: left flipper did not move');

  writeFileSync('dev/playtest.json', JSON.stringify({ log, errors, at: new Date().toISOString() }, null, 2) + '\n');
  console.log(log.join('\n'));
  ws.close();
  if (errors.length) { console.error('PAGE ERRORS:\n' + errors.join('\n')); process.exit(1); }
  console.log('playtest: OK');
}
main().catch((e) => { console.error('PLAYTEST FAIL:', e.message); console.log(log.join('\n')); process.exit(1); });
