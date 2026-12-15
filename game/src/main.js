// Lantern Lane — Spot the Difference: game logic.
//
// Two copies of a hand-drawn (in code) scene sit side by side. The right copy
// has a handful of objects in their "changed" form; click a difference on
// either picture to ring it on both. Three levels (5, then 7, then 9
// differences), a countdown, streak scoring, mistake penalties, paid hints,
// pause/mute/restart, and WebAudio blips — no assets, no network.

import { LEVELS, W, H } from './scenes.js';

const $ = (id) => document.getElementById(id);
const cvA = $('cvA'), cvB = $('cvB');
const ctxA = cvA.getContext('2d'), ctxB = cvB.getContext('2d');
const params = new URLSearchParams(location.search);
const seedBase = Number(params.get('seed')) || 20261215;
const shotMode = params.get('shot') || '';

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- sound (WebAudio, created lazily on first interaction) ----------
let audio = null, muted = false;
function beep(freq, dur, type, gain, slideTo) {
  if (muted) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') audio.resume();
    const t = audio.currentTime;
    const osc = audio.createOscillator(), g = audio.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(gain || 0.12, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(audio.destination);
    osc.start(t); osc.stop(t + dur + 0.02);
  } catch { /* sound is decoration; never break the game for it */ }
}
const sfx = {
  found: () => { beep(880, 0.14, 'sine', 0.14); setTimeout(() => beep(1318, 0.2, 'sine', 0.12), 70); },
  wrong: () => beep(190, 0.22, 'sawtooth', 0.07, 120),
  hint: () => beep(1046, 0.3, 'triangle', 0.1, 1568),
  win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => beep(f, 0.32, 'triangle', 0.13), i * 130)),
  lose: () => [392, 330, 262].forEach((f, i) => setTimeout(() => beep(f, 0.34, 'triangle', 0.11), i * 170)),
  click: () => beep(620, 0.06, 'sine', 0.06),
};

// ---------- state ----------
const G = {
  mode: 'title', // title | playing | paused | levelDone | gameOver | victory
  level: 0,
  scene: null,       // { name, sub, diffs, time, bg, objs }
  chosen: [],        // indices into scene.objs that differ
  found: new Set(),  // positions within chosen
  score: 0, levelStartScore: 0,
  streak: 0, mistakes: 0, hintsUsed: 0, hintsLeft: 3,
  timeLeft: 0, timeTotal: 0,
  flashes: [],       // wrong-click X marks {panel,x,y,until}
  sparkles: [],      // found bursts {x,y,born}
  hintPulse: null,   // {x,y,until}
  lastTick: 0,
  totalFound: 0, totalMistakes: 0,
};
const offA = document.createElement('canvas'); offA.width = W; offA.height = H;
const offB = document.createElement('canvas'); offB.width = W; offB.height = H;

function pickDifferences(scene, levelIdx) {
  const rng = mulberry32(seedBase + levelIdx * 1013904223);
  const pool = scene.objs.map((o, i) => i).filter((i) => scene.objs[i].diffable);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const minDist = levelIdx === 2 ? 64 : 80;
  const picked = [];
  for (const i of pool) {
    if (picked.length >= scene.diffs) break;
    const o = scene.objs[i];
    if (picked.every((p) => Math.hypot(scene.objs[p].x - o.x, scene.objs[p].y - o.y) >= minDist)) picked.push(i);
  }
  for (const i of pool) { // relax spacing only if the scene was too crowded
    if (picked.length >= scene.diffs) break;
    if (!picked.includes(i)) picked.push(i);
  }
  return picked;
}

function renderScene(off, changedSet) {
  const c = off.getContext('2d');
  c.clearRect(0, 0, W, H);
  G.scene.bg(c);
  G.scene.objs.forEach((o, i) => o.draw(c, changedSet.has(i)));
}

function loadLevel(idx, keepScore) {
  G.level = idx;
  G.scene = LEVELS[idx](mulberry32(seedBase + idx * 77));
  G.chosen = pickDifferences(G.scene, idx);
  G.found = new Set();
  G.streak = 0; G.mistakes = 0; G.hintsUsed = 0; G.hintsLeft = 3;
  G.timeTotal = G.scene.time; G.timeLeft = G.scene.time;
  G.flashes = []; G.sparkles = []; G.hintPulse = null;
  if (!keepScore) { G.score = 0; G.totalFound = 0; G.totalMistakes = 0; }
  G.levelStartScore = G.score;
  renderScene(offA, new Set());
  renderScene(offB, new Set(G.chosen));
  updateHud();
  setMsg(`${G.scene.name}: find ${G.scene.diffs} differences. Click either picture!`);
}

function remaining() { return G.chosen.length - G.found.size; }

function updateHud() {
  $('hudLevel').textContent = `${G.level + 1} · ${G.scene ? G.scene.name : ''}`;
  $('hudRemain').textContent = remaining();
  $('hudFound').textContent = `${G.found.size} / ${G.chosen.length}`;
  $('hudScore').textContent = G.score;
  $('hudStreak').textContent = '×' + (1 + Math.min(Math.max(G.streak - 1, 0), 4) * 0.5).toFixed(1).replace('.0', '');
  const t = Math.max(0, Math.ceil(G.timeLeft));
  $('hudTime').textContent = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
  const bar = $('timebar');
  bar.style.width = `${Math.max(0, (G.timeLeft / G.timeTotal) * 100)}%`;
  bar.classList.toggle('low', G.timeLeft <= 20 && G.mode === 'playing');
  $('hintBtn').textContent = `💡 Hint (−150) · ${G.hintsLeft} left`;
  $('hintBtn').disabled = G.mode !== 'playing' || G.hintsLeft <= 0;
  $('status').textContent =
    `Level ${G.level + 1} ${G.scene ? G.scene.name : ''}. ${remaining()} differences still to find. Score ${G.score}.`;
}
function setMsg(s) { $('msg').textContent = s; }

// ---------- drawing the two panels (scene + markers) ----------
function drawPanel(ctx, panel, now) {
  ctx.clearRect(0, 0, W, H);
  ctx.drawImage(panel === 'A' ? offA : offB, 0, 0);
  // hint pulse: a breathing ring around the neighbourhood of a difference
  if (G.hintPulse && now < G.hintPulse.until) {
    const k = 1 - (G.hintPulse.until - now) / 2600;
    const r = 74 + Math.sin(now / 160) * 9;
    ctx.beginPath(); ctx.arc(G.hintPulse.x, G.hintPulse.y, r, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(120,200,255,${0.95 - k * 0.4})`; ctx.lineWidth = 5;
    ctx.setLineDash([14, 10]); ctx.lineDashOffset = -now / 28; ctx.stroke(); ctx.setLineDash([]);
  }
  // found rings on both pictures
  for (const pos of G.found) {
    const o = G.scene.objs[G.chosen[pos]];
    const r = Math.max(o.r * 0.82, 26) + Math.sin(now / 420 + pos) * 1.6;
    ctx.beginPath(); ctx.arc(o.x, o.y, r, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,.92)'; ctx.lineWidth = 7; ctx.stroke();
    ctx.beginPath(); ctx.arc(o.x, o.y, r, 0, Math.PI * 2);
    ctx.strokeStyle = '#37c978'; ctx.lineWidth = 4; ctx.stroke();
    // little check badge
    const bx = o.x + r * 0.72, by = o.y - r * 0.72;
    ctx.beginPath(); ctx.arc(bx, by, 11, 0, Math.PI * 2);
    ctx.fillStyle = '#37c978'; ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(bx - 5, by); ctx.lineTo(bx - 1.4, by + 4); ctx.lineTo(bx + 5.4, by - 4.4);
    ctx.stroke();
  }
  // sparkles where a difference was just found
  G.sparkles = G.sparkles.filter((s) => now - s.born < 650);
  for (const s of G.sparkles) {
    const k = (now - s.born) / 650;
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + s.born % 1;
      const d = 14 + k * 46;
      ctx.beginPath();
      ctx.arc(s.x + Math.cos(a) * d, s.y + Math.sin(a) * d, 3.6 * (1 - k) + 0.6, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255,215,90,${1 - k})`; ctx.fill();
    }
  }
  // wrong-click X flashes (only on the panel that was clicked)
  G.flashes = G.flashes.filter((f) => now < f.until);
  for (const f of G.flashes) {
    if (f.panel !== panel) continue;
    const k = (f.until - now) / 620;
    ctx.strokeStyle = `rgba(229,72,77,${Math.min(1, k + 0.25)})`;
    ctx.lineWidth = 6; ctx.lineCap = 'round';
    const r = 15;
    ctx.beginPath();
    ctx.moveTo(f.x - r, f.y - r); ctx.lineTo(f.x + r, f.y + r);
    ctx.moveTo(f.x + r, f.y - r); ctx.lineTo(f.x - r, f.y + r);
    ctx.stroke();
    ctx.beginPath(); ctx.arc(f.x, f.y, 23, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(229,72,77,${0.55 * k})`; ctx.lineWidth = 3.4; ctx.stroke();
  }
  if (G.mode === 'paused') {
    ctx.fillStyle = 'rgba(10,14,30,.55)'; ctx.fillRect(0, 0, W, H);
  }
}

function frame(now) {
  if (G.mode === 'playing' && !shotMode) {
    const dt = Math.min(0.1, (now - G.lastTick) / 1000 || 0);
    G.timeLeft -= dt;
    if (G.timeLeft <= 10.05 && G.timeLeft > 0 && Math.ceil(G.timeLeft) !== Math.ceil(G.timeLeft + dt)) beep(990, 0.07, 'sine', 0.05);
    if (G.timeLeft <= 0) { G.timeLeft = 0; timeUp(); }
    updateHud();
  }
  G.lastTick = now;
  drawPanel(ctxA, 'A', now);
  drawPanel(ctxB, 'B', now);
  requestAnimationFrame(frame);
}

// ---------- gameplay ----------
const PRAISE = ['Found it! 🎉', 'Sharp eyes! 👀', 'There it is! ✨', 'Got one! 🏮', 'Nice spot! 🌟'];

function handleClick(panel, x, y) {
  if (G.mode !== 'playing') return 'ignored';
  // nearest unfound difference within its tolerance
  let best = -1, bestD = Infinity;
  G.chosen.forEach((objIdx, pos) => {
    if (G.found.has(pos)) return;
    const o = G.scene.objs[objIdx];
    const d = Math.hypot(o.x - x, o.y - y);
    const tol = Math.max(o.r, G.level === 2 ? 30 : 36);
    if (d <= tol && d < bestD) { best = pos; bestD = d; }
  });
  if (best >= 0) {
    G.found.add(best);
    G.streak += 1; G.totalFound += 1;
    const pts = 100 + 25 * Math.min(G.streak - 1, 4);
    G.score += pts;
    const o = G.scene.objs[G.chosen[best]];
    G.sparkles.push({ x: o.x, y: o.y, born: performance.now() });
    sfx.found();
    setMsg(remaining() > 0
      ? `${PRAISE[Math.floor(Math.random() * PRAISE.length)]} +${pts} — ${remaining()} still hiding…`
      : 'That was the last one! 🎊');
    updateHud();
    if (remaining() === 0) levelComplete();
    return 'found';
  }
  // clicking an already-found ring is free; anywhere else is a mistake
  for (const pos of G.found) {
    const o = G.scene.objs[G.chosen[pos]];
    if (Math.hypot(o.x - x, o.y - y) <= Math.max(o.r, 34)) { setMsg('Already ringed — keep looking! 🔍'); return 'already'; }
  }
  G.mistakes += 1; G.totalMistakes += 1; G.streak = 0;
  G.score = Math.max(0, G.score - 50);
  G.timeLeft = Math.max(0, G.timeLeft - 5);
  G.flashes.push({ panel, x, y, until: performance.now() + 620 });
  const box = panel === 'A' ? $('boxA') : $('boxB');
  box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake');
  sfx.wrong();
  setMsg('Nope — that part is identical. −50 pts, −5 seconds. 🙈');
  updateHud();
  if (G.timeLeft <= 0) timeUp();
  return 'wrong';
}

function useHint() {
  if (G.mode !== 'playing' || G.hintsLeft <= 0) return;
  const open = G.chosen.map((_, pos) => pos).filter((pos) => !G.found.has(pos));
  if (!open.length) return;
  const o = G.scene.objs[G.chosen[open[Math.floor(Math.random() * open.length)]]];
  G.hintsLeft -= 1; G.hintsUsed += 1;
  G.score = Math.max(0, G.score - 150);
  G.hintPulse = { x: o.x, y: o.y, until: performance.now() + 2600 };
  sfx.hint();
  setMsg('A hint! One difference is inside the blue ring… 💡');
  updateHud();
}

function starsForLevel() {
  let s = 3;
  if (G.mistakes >= 3 || G.hintsUsed >= 2) s -= 1;
  if (G.mistakes >= 6 || G.timeLeft < G.timeTotal * 0.18) s -= 1;
  return Math.max(1, s);
}

function levelComplete() {
  const bonus = Math.ceil(G.timeLeft) * 5;
  G.score += bonus;
  const stars = starsForLevel();
  const last = G.level === LEVELS.length - 1;
  G.mode = last ? 'victory' : 'levelDone';
  sfx.win();
  updateHud();
  const starHtml = '★★★'.slice(0, stars) + `<span class="off">${'★★★'.slice(stars)}</span>`;
  if (last) {
    showCard(`
      <h2>🏆 Lantern Master!</h2>
      <h3>You cleared all three scenes</h3>
      <div class="stars">${starHtml}</div>
      <p class="bigScore">${G.score} points</p>
      <p>${G.totalFound} differences found · ${G.totalMistakes} wrong clicks<br>
      Final time bonus +${bonus}. The lane, the harbor and the market<br>hold no more secrets from you.</p>
      <p><button id="cardBtn" type="button">▶ Play again</button></p>`);
    $('cardBtn').onclick = () => { sfx.click(); loadLevel(0, false); startPlay(); };
  } else {
    const next = LEVELS[G.level + 1](mulberry32(1));
    showCard(`
      <h2>🎉 ${G.scene.name} cleared!</h2>
      <h3>${G.scene.sub}</h3>
      <div class="stars">${starHtml}</div>
      <p class="bigScore">${G.score} points</p>
      <p>Time bonus +${bonus} · ${G.mistakes} wrong click${G.mistakes === 1 ? '' : 's'} · ${G.hintsUsed} hint${G.hintsUsed === 1 ? '' : 's'} used<br>
      Next: <b>${next.name}</b> — ${next.diffs} differences, and they get sneakier…</p>
      <p><button id="cardBtn" type="button">▶ Next level: ${next.name}</button></p>`);
    $('cardBtn').onclick = () => { sfx.click(); loadLevel(G.level + 1, true); startPlay(); };
  }
}

function timeUp() {
  if (G.mode !== 'playing') return;
  G.mode = 'gameOver';
  sfx.lose();
  updateHud();
  // reveal the ones that got away
  G.chosen.forEach((_, pos) => G.found.add(pos));
  showCard(`
    <h2>⏰ Time's up!</h2>
    <h3>${G.scene.name} keeps ${remaining() === 0 ? 'its last secret' : 'some secrets'} — the rings show where they hid</h3>
    <p class="bigScore">${G.score} points</p>
    <p>You found ${G.totalFound} difference${G.totalFound === 1 ? '' : 's'} across the journey.<br>
    Same scene, fresh clock — you know where to look now.</p>
    <p><button id="cardBtn" type="button">↻ Retry ${G.scene.name}</button>
       <button id="cardBtn2" type="button" class="ghost">Start over</button></p>`);
  $('cardBtn').onclick = () => { sfx.click(); G.score = G.levelStartScore; loadLevel(G.level, true); startPlay(); };
  $('cardBtn2').onclick = () => { sfx.click(); loadLevel(0, false); startPlay(); };
}

function showCard(html) {
  $('card').innerHTML = html;
  $('overlay').classList.remove('hidden');
  const b = $('cardBtn');
  if (b) b.focus({ preventScroll: true });
}
function hideCard() { $('overlay').classList.add('hidden'); }

function showTitle() {
  G.mode = 'title';
  showCard(`
    <h2>🏮 Lantern Lane</h2>
    <h3>Spot the Difference</h3>
    <p>Two pictures that look identical — except a handful of sneaky changes:
    a colour swapped, a cat moved, a cherry stolen. Click a difference on
    <b>either</b> picture to ring it on both, before the clock runs out.</p>
    <div class="levels">
      <div class="lv"><b>1 · Lantern Lane</b><span>5 differences · 2:30</span></div>
      <div class="lv"><b>2 · Harbor Morning</b><span>7 differences · 2:30</span></div>
      <div class="lv"><b>3 · Alpine Market</b><span>9 differences · 3:00</span></div>
    </div>
    <p>Wrong click: −50 pts and −5 seconds. Hint: −150. Streaks pay extra.</p>
    <p><button id="cardBtn" type="button">▶ Start spotting</button></p>`);
  $('cardBtn').onclick = () => { sfx.click(); loadLevel(0, false); startPlay(); };
  updateHud();
}

function startPlay() {
  G.mode = 'playing';
  hideCard();
  updateHud();
}
function togglePause() {
  if (G.mode === 'playing') {
    G.mode = 'paused';
    showCard(`<h2>⏸ Paused</h2><h3>${G.scene.name} — ${remaining()} still to find</h3>
      <p>The pictures are covered while you rest your eyes.</p>
      <p><button id="cardBtn" type="button">▶ Keep spotting</button></p>`);
    $('cardBtn').onclick = () => { sfx.click(); startPlay(); };
  } else if (G.mode === 'paused') {
    startPlay();
  }
  $('pauseBtn').textContent = G.mode === 'paused' ? '▶ Resume' : '⏸ Pause';
  updateHud();
}

// ---------- input wiring ----------
function panelClick(panel) {
  return (ev) => {
    const cv = panel === 'A' ? cvA : cvB;
    const rect = cv.getBoundingClientRect();
    const x = ((ev.clientX - rect.left) / rect.width) * W;
    const y = ((ev.clientY - rect.top) / rect.height) * H;
    handleClick(panel, x, y);
  };
}
cvA.addEventListener('pointerdown', panelClick('A'));
cvB.addEventListener('pointerdown', panelClick('B'));
$('hintBtn').addEventListener('click', useHint);
$('pauseBtn').addEventListener('click', togglePause);
$('restartBtn').addEventListener('click', () => {
  if (G.mode === 'title') return;
  sfx.click();
  G.score = G.levelStartScore;
  loadLevel(G.level, true);
  startPlay();
  $('pauseBtn').textContent = '⏸ Pause';
});
$('soundBtn').addEventListener('click', () => {
  muted = !muted;
  $('soundBtn').textContent = muted ? '🔇 Sound off' : '🔊 Sound on';
  if (!muted) sfx.click();
});
document.addEventListener('keydown', (ev) => {
  const k = ev.key.toLowerCase();
  if (k === 'h') useHint();
  else if (k === 'p' || k === 'escape') togglePause();
  else if (k === 'r' && G.mode !== 'title') $('restartBtn').click();
  else if (k === 'm') $('soundBtn').click();
  else if ((k === 'enter' || k === ' ') && G.mode !== 'playing') {
    const b = $('cardBtn');
    if (b && !$('overlay').classList.contains('hidden')) { ev.preventDefault(); b.click(); }
  }
});

// ---------- boot + screenshot staging (?shot=play|title|harbor|win) ----------
loadLevel(0, false);
if (shotMode === 'play') {
  G.mode = 'playing'; hideCard();
  G.found.add(0); G.found.add(1);
  G.score = 275; G.streak = 2; G.timeLeft = 107;
  setMsg('Sharp eyes! 👀 +125 — 3 still hiding…');
  updateHud();
} else if (shotMode === 'harbor') {
  loadLevel(1, false);
  G.mode = 'playing'; hideCard();
  G.found.add(0); G.found.add(1); G.found.add(2);
  G.score = 640; G.streak = 3; G.timeLeft = 84;
  setMsg('There it is! ✨ +150 — 4 still hiding…');
  updateHud();
} else if (shotMode === 'market') {
  loadLevel(2, false);
  G.mode = 'playing'; hideCard();
  G.found.add(0); G.found.add(1); G.found.add(2); G.found.add(3);
  G.score = 1180; G.streak = 4; G.timeLeft = 121;
  setMsg('Nice spot! 🌟 +175 — 5 still hiding…');
  updateHud();
} else if (shotMode === 'win') {
  G.mode = 'playing'; hideCard();
  G.chosen.forEach((_, pos) => G.found.add(pos));
  G.score = 700; G.streak = 5; G.timeLeft = 63; G.mistakes = 1;
  levelComplete();
} else {
  showTitle();
}
requestAnimationFrame(frame);

// Small handle for automated playtests (and curious consoles).
window.__game = {
  get mode() { return G.mode; },
  get level() { return G.level; },
  get score() { return G.score; },
  get foundCount() { return G.found.size; },
  get remaining() { return remaining(); },
  get timeLeft() { return G.timeLeft; },
  diffs: () => G.chosen.map((i, pos) => {
    const o = G.scene.objs[i];
    return { x: o.x, y: o.y, r: o.r, found: G.found.has(pos) };
  }),
  click: (panel, x, y) => handleClick(panel, x, y),
  start: () => { loadLevel(0, false); startPlay(); },
  hint: () => useHint(),
};
