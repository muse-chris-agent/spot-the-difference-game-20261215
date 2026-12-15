// Lantern Lane — scene builders.
//
// Each level is a list of painted objects over a painted backdrop. Every object
// knows its centre and click radius and how to draw itself twice: normally, and
// in its "changed" form (alt=true) used by the right-hand picture when that
// object is one of the level's chosen differences. A change is one of: a colour
// swap, a missing detail, an extra detail, a move, or a size change — always
// visible once you look at the right spot, never a single-pixel trick.
//
// All art is drawn in code with canvas paths; there are no image assets.

export const W = 600;
export const H = 500;

// ---------- tiny canvas helpers ----------
function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}
function circ(c, x, y, r, fill) {
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function ell(c, x, y, rx, ry, fill) {
  c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function poly(c, pts, fill) {
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function line(c, x1, y1, x2, y2, stroke, w) {
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2);
  c.strokeStyle = stroke; c.lineWidth = w || 2; c.lineCap = 'round'; c.stroke();
}
function grad(c, y0, y1, stops) {
  const g = c.createLinearGradient(0, y0, 0, y1);
  for (const [t, col] of stops) g.addColorStop(t, col);
  return g;
}
function text(c, s, x, y, size, fill, align) {
  c.fillStyle = fill;
  c.font = `800 ${size}px "Segoe UI", system-ui, sans-serif`;
  c.textAlign = align || 'center';
  c.textBaseline = 'middle';
  c.fillText(s, x, y);
}

// ---------- shared props (each takes alt for its changed form) ----------
function drawCloud(c, x, y, s, col, alt) {
  const dx = alt ? 26 : 0; // changed: drifted sideways
  c.fillStyle = col;
  for (const [ox, oy, r] of [[-34, 6, 20], [-12, -6, 26], [14, -4, 23], [36, 7, 17], [0, 9, 24]]) {
    c.beginPath(); c.arc(x + dx + ox * s, y + oy * s, r * s, 0, Math.PI * 2); c.fill();
  }
  rr(c, x + dx - 48 * s, y + 2 * s, 96 * s, 16 * s, 8 * s); c.fill();
}
function drawBird(c, x, y, s, col, alt) {
  if (alt) return; // changed: flown away
  c.strokeStyle = col; c.lineWidth = 2.4 * s; c.lineCap = 'round';
  c.beginPath();
  c.moveTo(x - 13 * s, y);
  c.quadraticCurveTo(x - 6 * s, y - 8 * s, x, y);
  c.quadraticCurveTo(x + 6 * s, y - 8 * s, x + 13 * s, y);
  c.stroke();
  circ(c, x, y + 1, 2.4 * s, col);
}
function drawStar(c, x, y, r, col, alt) {
  if (alt) { circ(c, x, y, r * 0.45, col); return; } // changed: dimmed to a dot
  c.fillStyle = col;
  c.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
    const rad = i % 2 === 0 ? r : r * 0.38;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
  }
  c.closePath(); c.fill();
}
function drawTree(c, x, y, s, leaf, leaf2, alt, fruit) {
  // trunk
  poly(c, [[x - 6 * s, y], [x + 6 * s, y], [x + 3 * s, y - 52 * s], [x - 3 * s, y - 52 * s]], '#6b4a2f');
  line(c, x, y - 40 * s, x - 22 * s, y - 66 * s, '#6b4a2f', 5 * s);
  line(c, x, y - 44 * s, x + 24 * s, y - 70 * s, '#6b4a2f', 5 * s);
  const blobs = [[0, -92, 40], [-34, -68, 30], [34, -68, 30], [-16, -104, 28], [18, -102, 27], [0, -70, 34]];
  blobs.forEach(([ox, oy, r], i) => circ(c, x + ox * s, y + oy * s, r * s, i % 2 ? leaf2 : leaf));
  if (fruit) {
    // changed: fruit colour swaps (or vanishes when fruitAlt is null)
    const col = alt ? fruit.alt : fruit.col;
    if (col) {
      const spots = [[-26, -84], [8, -112], [30, -76], [-6, -66], [20, -96], [-36, -62]];
      for (const [ox, oy] of spots) { circ(c, x + ox * s, y + oy * s, 5 * s, col); circ(c, x + ox * s - 1.5, y + oy * s - 1.5, 1.6 * s, 'rgba(255,255,255,.75)'); }
    }
  }
}
function drawLamp(c, x, y, s, alt) {
  line(c, x, y, x, y - 86 * s, '#2c3247', 5 * s);
  line(c, x - 12 * s, y, x + 12 * s, y, '#2c3247', 5 * s);
  circ(c, x, y - 58 * s, 4 * s, '#2c3247');
  const glow = alt ? '#8fd8ff' : '#ffd98a'; // changed: blue lamp instead of warm
  const g = c.createRadialGradient(x, y - 96 * s, 2, x, y - 96 * s, 44 * s);
  g.addColorStop(0, alt ? 'rgba(143,216,255,.55)' : 'rgba(255,205,110,.55)');
  g.addColorStop(1, 'rgba(255,205,110,0)');
  c.fillStyle = g; c.beginPath(); c.arc(x, y - 96 * s, 44 * s, 0, Math.PI * 2); c.fill();
  poly(c, [[x - 13 * s, y - 104 * s], [x + 13 * s, y - 104 * s], [x + 8 * s, y - 116 * s], [x - 8 * s, y - 116 * s]], '#2c3247');
  rr(c, x - 9 * s, y - 104 * s, 18 * s, 20 * s, 4 * s); c.fillStyle = glow; c.fill();
  c.strokeStyle = '#2c3247'; c.lineWidth = 2.4 * s; c.stroke();
  line(c, x, y - 104 * s, x, y - 84 * s, '#2c3247', 1.6 * s);
}
function drawWindow(c, x, y, w, h, lit, alt) {
  const on = alt ? !lit : lit; // changed: light toggles
  rr(c, x - w / 2 - 3, y - h / 2 - 3, w + 6, h + 6, 4); c.fillStyle = '#f3e9d2'; c.fill();
  rr(c, x - w / 2, y - h / 2, w, h, 3);
  c.fillStyle = on ? '#ffd98a' : '#33415f'; c.fill();
  if (on) { c.fillStyle = 'rgba(255,240,200,.85)'; c.fillRect(x - w / 2 + 3, y - h / 2 + 3, w * 0.36, h * 0.4); }
  line(c, x, y - h / 2, x, y + h / 2, '#8a7a5c', 2.4);
  line(c, x - w / 2, y, x + w / 2, y, '#8a7a5c', 2.4);
}
function drawCat(c, x, y, s, col, alt) {
  const dx = alt ? 30 * s : 0; // changed: cat has moved along
  x += dx;
  ell(c, x, y - 8 * s, 17 * s, 10 * s, col);                    // body
  circ(c, x + 15 * s, y - 17 * s, 9.5 * s, col);                // head
  poly(c, [[x + 8 * s, y - 24 * s], [x + 11 * s, y - 33 * s], [x + 15 * s, y - 25 * s]], col);
  poly(c, [[x + 17 * s, y - 25 * s], [x + 22 * s, y - 33 * s], [x + 24 * s, y - 23 * s]], col);
  c.strokeStyle = col; c.lineWidth = 4.5 * s; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x - 15 * s, y - 10 * s);
  c.quadraticCurveTo(x - 28 * s, y - 22 * s, x - 24 * s, y - 34 * s); c.stroke();
  circ(c, x + 18 * s, y - 18 * s, 1.7 * s, '#1c1c28');
  line(c, x - 6 * s, y - 2 * s, x - 6 * s, y + 3 * s, col, 4 * s);
  line(c, x + 8 * s, y - 2 * s, x + 8 * s, y + 3 * s, col, 4 * s);
}
function drawPerson(c, x, y, s, coat, hat, alt) {
  circ(c, x, y - 62 * s, 10 * s, '#f2c49b');                    // head
  // hat: changed form swaps its colour
  c.fillStyle = alt ? '#3f7fbf' : hat;
  c.beginPath(); c.arc(x, y - 66 * s, 11 * s, Math.PI, 0); c.fill();
  rr(c, x - 15 * s, y - 68 * s, 30 * s, 4.5 * s, 2 * s); c.fill();
  poly(c, [[x - 11 * s, y - 52 * s], [x + 11 * s, y - 52 * s], [x + 14 * s, y - 14 * s], [x - 14 * s, y - 14 * s]], coat);
  line(c, x - 11 * s, y - 48 * s, x - 20 * s, y - 26 * s, coat, 6.5 * s);
  line(c, x + 11 * s, y - 48 * s, x + 19 * s, y - 30 * s, coat, 6.5 * s);
  line(c, x - 6 * s, y - 14 * s, x - 7 * s, y, '#333a52', 6.5 * s);
  line(c, x + 6 * s, y - 14 * s, x + 8 * s, y, '#333a52', 6.5 * s);
  circ(c, x + 3.5 * s, y - 63 * s, 1.6 * s, '#26222e');
  c.strokeStyle = '#b5764f'; c.lineWidth = 1.6 * s;
  c.beginPath(); c.arc(x + 2 * s, y - 58 * s, 4 * s, 0.15 * Math.PI, 0.75 * Math.PI); c.stroke();
}
function drawFlowers(c, x, y, s, cols, alt) {
  // flower pot; changed form loses its tallest bloom
  poly(c, [[x - 15 * s, y], [x + 15 * s, y], [x + 11 * s, y - 20 * s], [x - 11 * s, y - 20 * s]], '#b0613c');
  rr(c, x - 17 * s, y - 25 * s, 34 * s, 7 * s, 3 * s); c.fillStyle = '#c9744a'; c.fill();
  const blooms = [[-11, -40], [0, -50], [11, -41], [-5, -34], [6, -35]];
  blooms.forEach(([ox, oy], i) => {
    if (alt && i === 1) return;
    line(c, x + ox * 0.4 * s, y - 22 * s, x + ox * s, y + oy * s, '#3e7d46', 2.2 * s);
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2;
      circ(c, x + ox * s + Math.cos(a) * 5 * s, y + oy * s + Math.sin(a) * 5 * s, 4.2 * s, cols[i % cols.length]);
    }
    circ(c, x + ox * s, y + oy * s, 3.4 * s, '#ffe08a');
  });
  ell(c, x - 8 * s, y - 28 * s, 7 * s, 3.4 * s, '#4c9957');
  ell(c, x + 9 * s, y - 29 * s, 7 * s, 3.4 * s, '#4c9957');
}
function drawBunting(c, x1, y1, x2, y2, sag, cols, alt) {
  // string of flags; changed form recolours every second flag
  const N = 9;
  c.strokeStyle = 'rgba(30,30,45,.65)'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(x1, y1);
  c.quadraticCurveTo((x1 + x2) / 2, Math.max(y1, y2) + sag * 2, x2, y2); c.stroke();
  for (let i = 0; i < N; i++) {
    const t = (i + 0.5) / N;
    const px = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * ((x1 + x2) / 2) + t * t * x2;
    const py = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * (Math.max(y1, y2) + sag * 2) + t * t * y2;
    const col = alt && i % 2 === 0 ? '#f4f1e6' : cols[i % cols.length];
    poly(c, [[px - 9, py], [px + 9, py], [px, py + 20]], col);
  }
}
function drawBalloon(c, x, y, s, col, alt) {
  const k = alt ? 0.72 : 1; // changed: balloon shrinks
  c.strokeStyle = 'rgba(40,40,60,.7)'; c.lineWidth = 1.6;
  c.beginPath(); c.moveTo(x, y + 30 * s * k);
  c.quadraticCurveTo(x + 6 * s, y + 52 * s, x - 2 * s, y + 74 * s); c.stroke();
  ell(c, x, y, 21 * s * k, 26 * s * k, col);
  poly(c, [[x - 4 * s, y + 26 * s * k], [x + 4 * s, y + 26 * s * k], [x, y + 33 * s * k]], col);
  ell(c, x - 7 * s * k, y - 10 * s * k, 5.5 * s * k, 9 * s * k, 'rgba(255,255,255,.5)');
}
function drawCrate(c, x, y, s, alt) {
  rr(c, x - 24 * s, y - 34 * s, 48 * s, 34 * s, 3 * s); c.fillStyle = '#a97a4b'; c.fill();
  c.strokeStyle = '#7d5830'; c.lineWidth = 2.4 * s; c.stroke();
  line(c, x - 24 * s, y - 34 * s, x + 24 * s, y, '#7d5830', 2 * s);
  line(c, x + 24 * s, y - 34 * s, x - 24 * s, y, '#7d5830', 2 * s);
  if (!alt) { // changed: the apples on top are gone
    for (const [ox, oy] of [[-13, -40], [0, -44], [13, -40], [-6, -37], [7, -37]]) {
      circ(c, x + ox * s, y + oy * s, 7 * s, '#d64541');
      line(c, x + ox * s, y + oy * s - 6 * s, x + ox * s + 2 * s, y + oy * s - 10 * s, '#5d4028', 1.8 * s);
    }
  }
}
function drawBarrel(c, x, y, s, alt) {
  const col = alt ? '#4f7fa8' : '#8a5a34'; // changed: painted blue
  rr(c, x - 17 * s, y - 42 * s, 34 * s, 42 * s, 7 * s); c.fillStyle = col; c.fill();
  ell(c, x, y - 42 * s, 17 * s, 5 * s, alt ? '#6b9cc4' : '#a97a4b');
  for (const oy of [-32, -12]) {
    c.strokeStyle = 'rgba(40,26,14,.55)'; c.lineWidth = 3.4 * s;
    c.beginPath(); c.moveTo(x - 17 * s, y + oy * s); c.lineTo(x + 17 * s, y + oy * s); c.stroke();
  }
  line(c, x - 6 * s, y - 40 * s, x - 6 * s, y - 2 * s, 'rgba(0,0,0,.18)', 2 * s);
  line(c, x + 7 * s, y - 40 * s, x + 7 * s, y - 2 * s, 'rgba(0,0,0,.18)', 2 * s);
}

// ---------- level 1: Lantern Lane (dusk street) ----------
function levelLane(rng) {
  const objs = [];
  const add = (x, y, r, draw, diffable = true) => objs.push({ x, y, r, draw, diffable });
  const bg = (c) => {
    c.fillStyle = grad(c, 0, 500, [[0, '#232c52'], [0.45, '#4a3f6e'], [0.72, '#8a5a72'], [1, '#5d4a63']]);
    c.fillRect(0, 0, W, H);
    // distant rooftops
    c.fillStyle = '#2c2c4c';
    const roofs = [[0, 210, 90], [80, 190, 110], [180, 215, 90], [265, 185, 120], [380, 210, 95], [465, 192, 135]];
    for (const [x, y, w] of roofs) { c.fillRect(x, y, w, 160); poly(c, [[x - 6, y], [x + w / 2, y - 42], [x + w + 6, y]], '#2c2c4c'); }
    c.fillStyle = 'rgba(255,214,140,.5)';
    for (let i = 0; i < 26; i++) c.fillRect(14 + ((i * 67) % 560), 225 + ((i * 41) % 95), 7, 9);
    // street
    c.fillStyle = grad(c, 392, 500, [[0, '#4b4258'], [1, '#332c40']]);
    c.fillRect(0, 392, W, 108);
    c.fillStyle = '#5a4f68'; c.fillRect(0, 392, W, 8);
    c.strokeStyle = 'rgba(255,255,255,.07)'; c.lineWidth = 2;
    for (let i = 0; i < 7; i++) { c.beginPath(); c.moveTo(0, 412 + i * 14); c.lineTo(W, 406 + i * 14); c.stroke(); }
    for (let i = 0; i < 12; i++) { c.beginPath(); c.moveTo(i * 56 + (i % 2) * 20, 400); c.lineTo(i * 56 - 14, 500); c.stroke(); }
  };
  // sky objects
  add(516, 66, 34, (c, alt) => { // moon: changed form is a crescent
    const g = c.createRadialGradient(516, 66, 4, 516, 66, 58);
    g.addColorStop(0, 'rgba(255,244,200,.5)'); g.addColorStop(1, 'rgba(255,244,200,0)');
    c.fillStyle = g; c.beginPath(); c.arc(516, 66, 58, 0, Math.PI * 2); c.fill();
    circ(c, 516, 66, 27, '#f7ecc4');
    circ(c, 506, 58, 5, '#e8d9a8'); circ(c, 526, 76, 4, '#e8d9a8'); circ(c, 520, 52, 3, '#e8d9a8');
    if (alt) circ(c, 530, 58, 23, '#33355e');
  });
  const starSpots = [[52, 44], [128, 84], [214, 38], [318, 70], [404, 34], [452, 104], [84, 138], [262, 118], [356, 132]];
  starSpots.forEach(([x, y], i) => add(x, y, 20, (c, alt) => drawStar(c, x, y, 8 + (i % 3) * 2, '#ffeec2', alt), i % 2 === 0));
  add(150, 92, 42, (c, alt) => drawCloud(c, 150, 92, 0.85, 'rgba(70,66,110,.9)', alt));
  add(382, 62, 42, (c, alt) => drawCloud(c, 382, 62, 0.7, 'rgba(84,76,122,.9)', alt));
  add(236, 150, 24, (c, alt) => drawBird(c, 236, 150, 1, '#1e2242', alt));
  add(300, 128, 24, (c, alt) => drawBird(c, 300, 128, 0.8, '#1e2242', alt));
  add(452, 158, 24, (c, alt) => drawBird(c, 452, 158, 0.9, '#1e2242', alt));
  // houses
  const house = (x, base, w, h, wall, roof, doorCol, winLit) => {
    add(x + w / 2, base - h / 2 - 14, Math.max(w, h) / 2, (c, alt) => {
      rr(c, x, base - h, w, h, 4); c.fillStyle = wall; c.fill();
      c.fillStyle = 'rgba(0,0,0,.14)'; c.fillRect(x, base - 14, w, 14);
      poly(c, [[x - 12, base - h], [x + w / 2, base - h - 52], [x + w + 12, base - h]], alt ? '#3f6d8e' : roof);
      line(c, x - 12, base - h, x + w + 12, base - h, 'rgba(0,0,0,.25)', 3);
    });
    add(x + w * 0.28, base - h * 0.68, 26, (c, alt) => drawWindow(c, x + w * 0.28, base - h * 0.68, 26, 34, winLit, alt));
    add(x + w * 0.72, base - h * 0.68, 26, (c, alt) => drawWindow(c, x + w * 0.72, base - h * 0.68, 26, 34, !winLit, alt));
    add(x + w / 2, base - 34, 30, (c, alt) => { // door: changed colour + wreath appears/vanishes
      rr(c, x + w / 2 - 17, base - 68, 34, 68, 14); c.fillStyle = alt ? '#7a4fa3' : doorCol; c.fill();
      c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = 2.4; c.stroke();
      circ(c, x + w / 2 + 9, base - 34, 3.2, '#ffd98a');
      if (!alt) {
        c.strokeStyle = '#3e7d46'; c.lineWidth = 5;
        c.beginPath(); c.arc(x + w / 2, base - 50, 9, 0, Math.PI * 2); c.stroke();
        circ(c, x + w / 2, base - 59, 3, '#d64541'); circ(c, x + w / 2 - 8, base - 45, 3, '#d64541'); circ(c, x + w / 2 + 8, base - 45, 3, '#d64541');
      }
    });
  };
  house(18, 396, 128, 168, '#c98d64', '#8e4438', '#5d7d4f', true);
  house(238, 396, 140, 196, '#a8b8d8', '#54436e', '#b0524a', false);
  house(462, 396, 122, 158, '#d8b878', '#7a4a3a', '#3f6d8e', true);
  // bakery shop between houses
  add(196, 300, 52, (c, alt) => {
    rr(c, 152, 262, 88, 134, 4); c.fillStyle = '#e8d9b8'; c.fill();
    // striped awning: changed form swaps stripe colour
    for (let i = 0; i < 6; i++) {
      c.fillStyle = i % 2 ? '#f4ecd8' : (alt ? '#3f8e6d' : '#c24b4b');
      poly(c, [[150 + i * 15.5, 292], [165.5 + i * 15.5, 292], [168 + i * 15.5, 316], [147 + i * 15.5, 316]], c.fillStyle);
    }
    rr(c, 164, 322, 64, 48, 4); c.fillStyle = '#ffe3a1'; c.fill();
    c.strokeStyle = '#8a6a44'; c.lineWidth = 3; c.stroke();
    line(c, 196, 322, 196, 370, '#8a6a44', 2.4);
    for (const [ox, oy] of [[178, 356], [196, 350], [214, 356]]) { ell(c, ox, oy, 10, 6, '#c98d4b'); line(c, ox - 5, oy - 3, ox + 5, oy - 3, '#9a6830', 2); }
    rr(c, 158, 238, 76, 24, 6); c.fillStyle = '#6e4430'; c.fill();
    text(c, 'BAKERY', 196, 251, 15, '#ffd98a');
  });
  add(196, 222, 26, (c, alt) => { // hanging sign: changed form shows a pretzel instead of a loaf
    line(c, 196, 196, 196, 208, '#2c3247', 3);
    circ(c, 196, 224, 17, '#f4ecd8');
    c.strokeStyle = '#6e4430'; c.lineWidth = 3; c.beginPath(); c.arc(196, 224, 17, 0, Math.PI * 2); c.stroke();
    if (alt) {
      c.strokeStyle = '#a96a34'; c.lineWidth = 4;
      c.beginPath(); c.arc(196, 222, 8, 0, Math.PI * 2); c.stroke();
      line(c, 190, 228, 202, 216, '#a96a34', 3.4); line(c, 202, 228, 190, 216, '#a96a34', 3.4);
    } else {
      ell(c, 196, 224, 11, 7, '#c98d4b');
      line(c, 189, 220, 193, 224, '#9a6830', 2); line(c, 196, 219, 200, 223, '#9a6830', 2);
    }
  });
  // chimney smoke over middle house
  add(352, 168, 30, (c, alt) => {
    rr(c, 340, 176, 24, 34, 2); c.fillStyle = '#7a5a52'; c.fill();
    if (!alt) for (const [ox, oy, r] of [[0, -12, 9], [8, -28, 12], [20, -46, 15]]) circ(c, 352 + ox, 176 + oy, r, 'rgba(230,230,240,.55)');
  });
  // string lanterns across the lane
  add(300, 196, 60, (c, alt) => {
    const cols = ['#ff9d5c', '#ffd23e', '#ff6b81', '#7dd8a8', '#8fd8ff'];
    c.strokeStyle = 'rgba(20,20,38,.7)'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(30, 176); c.quadraticCurveTo(300, 252, 570, 172); c.stroke();
    for (let i = 0; i < 11; i++) {
      const t = (i + 0.5) / 11;
      const px = (1 - t) * (1 - t) * 30 + 2 * (1 - t) * t * 300 + t * t * 570;
      const py = (1 - t) * (1 - t) * 176 + 2 * (1 - t) * t * 252 + t * t * 172;
      const col = alt && i === 5 ? '#c9a8ff' : cols[i % cols.length];
      const g = c.createRadialGradient(px, py + 12, 1, px, py + 12, 20);
      g.addColorStop(0, 'rgba(255,220,150,.5)'); g.addColorStop(1, 'rgba(255,220,150,0)');
      c.fillStyle = g; c.beginPath(); c.arc(px, py + 12, 20, 0, Math.PI * 2); c.fill();
      line(c, px, py, px, py + 4, '#2c3247', 2);
      ell(c, px, py + 13, 8, 10, col);
      line(c, px - 8, py + 13, px + 8, py + 13, 'rgba(0,0,0,.22)', 1.6);
    }
  });
  // street furniture & life
  add(168, 396, 40, (c, alt) => drawLamp(c, 168, 398, 1, alt));
  add(428, 396, 40, (c, alt) => drawLamp(c, 428, 398, 1, alt));
  add(88, 402, 46, (c, alt) => drawTree(c, 88, 404, 0.82, '#3f6d4f', '#4c8560', alt, { col: '#ff9d5c', alt: '#ffd23e' }));
  add(548, 402, 46, (c, alt) => drawTree(c, 548, 404, 0.78, '#466e57', '#55855f', alt, { col: '#ff6b81', alt: null }));
  add(300, 448, 34, (c, alt) => { // bench: changed form loses its cushion
    for (const oy of [-34, -24]) { rr(c, 262, 448 + oy, 76, 7, 3); c.fillStyle = '#7d5830'; c.fill(); }
    rr(c, 262, 428, 76, 8, 3); c.fillStyle = '#96683a'; c.fill();
    if (!alt) { rr(c, 282, 418, 36, 12, 5); c.fillStyle = '#c24b6e'; c.fill(); }
    line(c, 270, 436, 270, 452, '#2c3247', 5); line(c, 330, 436, 330, 452, '#2c3247', 5);
  });
  add(120, 462, 30, (c, alt) => drawCat(c, 112, 468, 1.05, '#e8913f', alt));
  add(478, 452, 34, (c, alt) => drawPerson(c, 478, 470, 1.05, '#7a4fa3', '#ffd23e', alt));
  add(206, 458, 30, (c, alt) => drawPerson(c, 206, 474, 0.92, '#3f8e6d', '#e5484d', alt));
  add(40, 470, 28, (c, alt) => drawFlowers(c, 40, 482, 1, ['#ff6b81', '#ffd23e', '#c9a8ff'], alt));
  add(392, 468, 28, (c, alt) => drawFlowers(c, 392, 480, 0.95, ['#8fd8ff', '#ff9d5c', '#ff6b81'], alt));
  add(566, 466, 28, (c, alt) => drawFlowers(c, 566, 478, 0.9, ['#ffd23e', '#ff6b81', '#f4f1e6'], alt));
  add(330, 478, 30, (c, alt) => drawCrate(c, 330, 490, 0.9, alt));
  add(70, 428, 26, (c, alt) => { // mailbox: changed form flag up/down + colour
    line(c, 70, 452, 70, 428, '#4a4238', 5);
    rr(c, 48, 402, 44, 28, 12); c.fillStyle = alt ? '#3f7fbf' : '#c24b4b'; c.fill();
    c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = 2; c.stroke();
    circ(c, 86, 416, 3, '#f4ecd8');
    if (alt) { line(c, 52, 410, 52, 392, '#f4ecd8', 3); poly(c, [[52, 392], [66, 396], [52, 401]], '#ffd23e'); }
  });
  add(512, 430, 34, (c, alt) => { // bicycle leaning: changed form basket flowers vanish
    c.strokeStyle = '#d8dce8'; c.lineWidth = 3;
    for (const ox of [-24, 24]) { c.beginPath(); c.arc(512 + ox, 446, 15, 0, Math.PI * 2); c.stroke(); }
    line(c, 488, 446, 508, 420, '#d8dce8', 3); line(c, 508, 420, 536, 446, '#d8dce8', 3);
    line(c, 508, 420, 530, 420, '#d8dce8', 3); line(c, 530, 420, 536, 446, '#d8dce8', 3);
    line(c, 500, 416, 514, 416, '#8a5a34', 4.4);
    rr(c, 528, 404, 22, 16, 3); c.fillStyle = '#a97a4b'; c.fill();
    if (!alt) { circ(c, 534, 402, 5, '#ff6b81'); circ(c, 543, 400, 5, '#ffd23e'); circ(c, 539, 406, 4.4, '#c9a8ff'); }
  });
  add(258, 486, 30, (c, alt) => { // puddle with moon reflection: changed form has a paper boat
    ell(c, 258, 486, 46, 9, 'rgba(140,170,230,.4)');
    ell(c, 246, 484, 18, 3.4, 'rgba(255,244,200,.55)');
    if (alt) { poly(c, [[272, 484], [292, 484], [286, 478], [278, 478]], '#f4f1e6'); poly(c, [[282, 478], [282, 468], [290, 478]], '#e8e2d2'); }
  });
  void rng;
  return { name: 'Lantern Lane', sub: 'A dusky street, strung with lanterns', diffs: 5, time: 150, bg, objs };
}

// ---------- level 2: Harbor Morning ----------
function levelHarbor(rng) {
  const objs = [];
  const add = (x, y, r, draw, diffable = true) => objs.push({ x, y, r, draw, diffable });
  const bg = (c) => {
    c.fillStyle = grad(c, 0, 330, [[0, '#7ec8e8'], [0.6, '#bfe6f2'], [1, '#fdeecb']]);
    c.fillRect(0, 0, W, 332);
    // far headland
    poly(c, [[0, 332], [0, 268], [90, 238], [190, 272], [250, 332]], '#6d9e8a');
    poly(c, [[600, 332], [600, 282], [520, 252], [452, 288], [420, 332]], '#7fae96');
    // sea
    c.fillStyle = grad(c, 330, 500, [[0, '#3f9db8'], [0.5, '#2f86a8'], [1, '#226b8e']]);
    c.fillRect(0, 330, W, 170);
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2.4; c.lineCap = 'round';
    for (let i = 0; i < 26; i++) {
      const x = 16 + ((i * 83) % 560), y = 346 + ((i * 37) % 140), w = 16 + (i % 4) * 7;
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + w / 2, y - 5, x + w, y); c.stroke();
    }
    // sandy dock strip at the bottom
    c.fillStyle = '#e8cf9e'; c.fillRect(0, 462, W, 38);
    c.fillStyle = 'rgba(180,140,80,.5)';
    for (let i = 0; i < 30; i++) circ(c, 12 + ((i * 61) % 576), 470 + ((i * 23) % 24), 2, 'rgba(180,140,80,.5)');
  };
  add(84, 74, 40, (c, alt) => { // sun: changed form wears sunglasses
    const g = c.createRadialGradient(84, 74, 6, 84, 74, 72);
    g.addColorStop(0, 'rgba(255,230,150,.65)'); g.addColorStop(1, 'rgba(255,230,150,0)');
    c.fillStyle = g; c.beginPath(); c.arc(84, 74, 72, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#ffb84d'; c.lineWidth = 4; c.lineCap = 'round';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.4;
      line(c, 84 + Math.cos(a) * 38, 74 + Math.sin(a) * 38, 84 + Math.cos(a) * 48, 74 + Math.sin(a) * 48, '#ffb84d', 4);
    }
    circ(c, 84, 74, 31, '#ffd23e');
    circ(c, 84, 74, 31, 'rgba(255,180,60,.0)');
    if (alt) {
      rr(c, 60, 62, 20, 13, 5); c.fillStyle = '#26304a'; c.fill();
      rr(c, 88, 62, 20, 13, 5); c.fill();
      line(c, 80, 67, 88, 67, '#26304a', 3.4);
    } else {
      circ(c, 74, 68, 3, '#8a5a14'); circ(c, 94, 68, 3, '#8a5a14');
    }
    c.strokeStyle = '#8a5a14'; c.lineWidth = 2.6;
    c.beginPath(); c.arc(84, 78, 11, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
    circ(c, 64, 80, 5, 'rgba(255,140,110,.55)'); circ(c, 104, 80, 5, 'rgba(255,140,110,.55)');
  });
  add(238, 70, 44, (c, alt) => drawCloud(c, 238, 70, 0.95, 'rgba(255,255,255,.95)', alt));
  add(442, 52, 40, (c, alt) => drawCloud(c, 442, 52, 0.8, 'rgba(255,255,255,.92)', alt));
  add(540, 118, 36, (c, alt) => drawCloud(c, 540, 118, 0.66, 'rgba(255,255,255,.9)', alt));
  add(330, 128, 24, (c, alt) => drawBird(c, 330, 128, 1.05, '#3a5a78', alt));
  add(392, 104, 24, (c, alt) => drawBird(c, 392, 104, 0.85, '#3a5a78', alt));
  add(176, 142, 24, (c, alt) => drawBird(c, 176, 142, 0.9, '#3a5a78', alt));
  // lighthouse on the right headland
  add(512, 232, 52, (c, alt) => {
    poly(c, [[486, 330], [500, 196], [524, 196], [538, 330]], '#f4f1e6');
    // stripes: changed form turns them teal
    const stripe = alt ? '#2f9e8f' : '#d64541';
    poly(c, [[496, 238], [528, 238], [531, 268], [493, 268]], stripe);
    poly(c, [[490, 292], [534, 292], [536, 318], [488, 318]], stripe);
    rr(c, 496, 168, 32, 30, 4); c.fillStyle = '#33415f'; c.fill();
    circ(c, 512, 183, 10, '#ffe9a1');
    poly(c, [[490, 168], [512, 146], [534, 168]], '#33415f');
    rr(c, 503, 300, 18, 30, 8); c.fillStyle = '#6e4430'; c.fill();
    drawWindow(c, 512, 222, 13, 17, true, false);
    ell(c, 512, 334, 44, 9, '#5d8a72');
  });
  // shore cottages, left
  const cottage = (x, base, w, h, wall, roof) => {
    add(x + w / 2, base - h / 2 - 10, w / 2 + 8, (c, alt) => {
      rr(c, x, base - h, w, h, 3); c.fillStyle = wall; c.fill();
      poly(c, [[x - 9, base - h], [x + w / 2, base - h - 38], [x + w + 9, base - h]], alt ? '#2f9e8f' : roof);
    });
    add(x + w * 0.3, base - h * 0.62, 22, (c, alt) => drawWindow(c, x + w * 0.3, base - h * 0.62, 20, 26, true, alt));
    add(x + w * 0.72, base - h * 0.4, 24, (c, alt) => {
      rr(c, x + w * 0.72 - 12, base - 52, 24, 52, 10); c.fillStyle = alt ? '#c24b6e' : '#3f6d8e'; c.fill();
      circ(c, x + w * 0.72 + 6, base - 26, 2.6, '#ffd98a');
    });
  };
  cottage(26, 336, 96, 96, '#f2e3c2', '#c25b4b');
  cottage(140, 340, 84, 80, '#cfe4ee', '#546e8e');
  // boats
  const boat = (x, y, s, hull, sail, flag) => {
    add(x, y - 46 * s, 52 * s, (c, alt) => {
      line(c, x, y - 8 * s, x, y - 104 * s, '#6b4a2f', 4.4 * s);
      // main sail: changed form swaps its colour
      poly(c, [[x + 4 * s, y - 100 * s], [x + 4 * s, y - 16 * s], [x + 52 * s, y - 16 * s]], alt ? '#ffd23e' : sail);
      poly(c, [[x - 4 * s, y - 92 * s], [x - 4 * s, y - 16 * s], [x - 38 * s, y - 16 * s]], '#f7f2e2');
      c.strokeStyle = 'rgba(90,70,50,.35)'; c.lineWidth = 1.6 * s;
      c.beginPath(); c.moveTo(x + 4 * s, y - 100 * s); c.lineTo(x + 52 * s, y - 16 * s); c.stroke();
      poly(c, [[x - 58 * s, y - 12 * s], [x + 62 * s, y - 12 * s], [x + 44 * s, y + 14 * s], [x - 40 * s, y + 14 * s]], hull);
      c.fillStyle = 'rgba(255,255,255,.85)'; c.fillRect(x - 58 * s, y - 14 * s, 120 * s, 5 * s);
      for (const ox of [-28, 0, 28]) circ(c, x + ox * s, y + 1 * s, 5.4 * s, '#ffe9a1');
      ell(c, x, y + 20 * s, 58 * s, 6 * s, 'rgba(255,255,255,.35)');
    });
    add(x + 12 * s, y - 110 * s, 22 * s, (c, alt) => { // mast flag: changed form flies the other way
      line(c, x, y - 104 * s, x, y - 122 * s, '#6b4a2f', 3 * s);
      if (alt) poly(c, [[x, y - 122 * s], [x - 26 * s, y - 116 * s], [x, y - 109 * s]], flag);
      else poly(c, [[x, y - 122 * s], [x + 26 * s, y - 116 * s], [x, y - 109 * s]], flag);
    });
  };
  boat(196, 398, 1.0, '#c24b4b', '#f7f2e2', '#2f9e8f');
  boat(408, 372, 0.78, '#3f6d8e', '#ffe3a1', '#e5484d');
  boat(516, 428, 0.62, '#7a4fa3', '#f7f2e2', '#ffd23e');
  // buoys, gull on a post, dock clutter
  const buoy = (x, y, col) => add(x, y, 26, (c, alt) => {
    const k = alt ? 1.35 : 1; // changed: buoy grows
    ell(c, x, y + 12, 24 * k, 5, 'rgba(255,255,255,.4)');
    poly(c, [[x - 13 * k, y + 12], [x + 13 * k, y + 12], [x + 8 * k, y - 14 * k], [x - 8 * k, y - 14 * k]], col);
    c.fillStyle = '#f4f1e6'; c.fillRect(x - 11 * k, y - 2, 22 * k, 6);
    circ(c, x, y - 18 * k, 5 * k, col);
  });
  buoy(96, 404, '#e5484d');
  buoy(316, 436, '#ff9d5c');
  add(560, 372, 30, (c, alt) => { // gull on post: changed form faces away / missing scarf
    rr(c, 552, 384, 16, 62, 4); c.fillStyle = '#7d5830'; c.fill();
    ell(c, 560, 372, 21, 13, '#f7f9fc');
    circ(c, 578, 360, 10, '#f7f9fc');
    poly(c, [[586, 358], [600, 362], [586, 366]], '#ff9d3c');
    circ(c, 580, 358, 2, '#26304a');
    poly(c, [[542, 366], [524, 358], [540, 378]], '#d5dee8');
    if (!alt) { c.strokeStyle = '#e5484d'; c.lineWidth = 5; c.beginPath(); c.arc(573, 368, 8, 0.2, Math.PI * 1.15); c.stroke(); }
    line(c, 556, 384, 556, 390, '#ff9d3c', 2.6); line(c, 566, 384, 566, 390, '#ff9d3c', 2.6);
  });
  add(64, 470, 30, (c, alt) => drawCrate(c, 64, 484, 0.95, alt));
  add(150, 472, 26, (c, alt) => drawBarrel(c, 150, 488, 0.95, alt));
  add(452, 470, 28, (c, alt) => drawPerson(c, 452, 492, 0.98, '#e8a13c', '#f4f1e6', alt));
  add(262, 478, 30, (c, alt) => { // crab: changed form loses a claw
    ell(c, 262, 482, 20, 12, '#e05b3c');
    circ(c, 254, 468, 4.4, '#fff'); circ(c, 270, 468, 4.4, '#fff');
    circ(c, 254, 468, 2.2, '#26304a'); circ(c, 270, 468, 2.2, '#26304a');
    circ(c, 236, 470, 10, '#e05b3c'); circ(c, 231, 464, 6, '#f2e3c2');
    if (!alt) { circ(c, 288, 470, 10, '#e05b3c'); circ(c, 293, 464, 6, '#f2e3c2'); }
    for (const sgn of [-1, 1]) for (let i = 0; i < 3; i++)
      line(c, 262 + sgn * 16, 486 + i * 3, 262 + sgn * (30 + i * 3), 492 + i * 2, '#c24b34', 3.4);
    c.strokeStyle = '#8e3423'; c.lineWidth = 2.2;
    c.beginPath(); c.arc(262, 480, 7, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
  });
  add(356, 482, 26, (c, alt) => { // starfish: changed colour
    const col = alt ? '#c25ba8' : '#ff9d5c';
    c.fillStyle = col; c.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      const rad = i % 2 === 0 ? 19 : 8.5;
      const px = 356 + Math.cos(a) * rad, py = 482 + Math.sin(a) * rad * 0.82;
      if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
    }
    c.closePath(); c.fill();
    for (const [ox, oy] of [[0, 0], [-8, 4], [8, 4], [0, -9]]) circ(c, 356 + ox, 482 + oy, 2.2, 'rgba(255,255,255,.7)');
  });
  add(540, 484, 26, (c, alt) => { // shells: changed form one shell is a pearl oyster
    ell(c, 528, 486, 13, 9, '#f2c9d8');
    c.strokeStyle = '#d89ab2'; c.lineWidth = 2;
    for (const ox of [-7, 0, 7]) { c.beginPath(); c.moveTo(528, 494); c.lineTo(528 + ox, 479); c.stroke(); }
    if (alt) { ell(c, 556, 488, 13, 8, '#8a7a9e'); circ(c, 556, 484, 5.4, '#fdf6ff'); circ(c, 554, 482, 1.8, '#fff'); }
    else { ell(c, 556, 486, 12, 9, '#ffe3a1'); c.strokeStyle = '#d8ae62'; for (const ox of [-6, 0, 6]) { c.beginPath(); c.moveTo(556, 494); c.lineTo(556 + ox, 479); c.stroke(); } }
  });
  add(316, 330, 34, (c, alt) => drawBunting(c, 252, 306, 384, 300, 20, ['#e5484d', '#ffd23e', '#2f9e8f', '#3f7fbf'], alt));
  void rng;
  return { name: 'Harbor Morning', sub: 'Boats, buoys and one smug seagull', diffs: 7, time: 150, bg, objs };
}

// ---------- level 3: Alpine Market ----------
function levelMarket(rng) {
  const objs = [];
  const add = (x, y, r, draw, diffable = true) => objs.push({ x, y, r, draw, diffable });
  const bg = (c) => {
    c.fillStyle = grad(c, 0, 360, [[0, '#8fc3e8'], [0.55, '#cfe8f4'], [1, '#fdf0d8']]);
    c.fillRect(0, 0, W, H);
    // mountains with snow caps
    const mtn = (x, peak, w, col) => {
      poly(c, [[x - w / 2, 356], [x, peak], [x + w / 2, 356]], col);
      poly(c, [[x - w * 0.16, peak + (356 - peak) * 0.32], [x, peak], [x + w * 0.16, peak + (356 - peak) * 0.32],
               [x + w * 0.07, peak + (356 - peak) * 0.42], [x, peak + (356 - peak) * 0.34],
               [x - w * 0.07, peak + (356 - peak) * 0.44]], '#ffffff');
    };
    mtn(90, 92, 300, '#7d94b8');
    mtn(300, 56, 340, '#6d86ac');
    mtn(512, 108, 290, '#87a2c2');
    // meadow + market square
    c.fillStyle = grad(c, 350, 500, [[0, '#8fbf72'], [0.35, '#7aab5e'], [1, '#5d8a48']]);
    c.fillRect(0, 350, W, 150);
    c.fillStyle = '#d9c49a';
    c.beginPath(); c.ellipse(300, 468, 310, 52, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = 'rgba(160,130,80,.45)'; c.lineWidth = 2;
    for (let i = 0; i < 5; i++) { c.beginPath(); c.ellipse(300, 468, 290 - i * 52, 46 - i * 8, 0, 0, Math.PI * 2); c.stroke(); }
    c.fillStyle = 'rgba(255,255,255,.8)';
    for (let i = 0; i < 34; i++) circ(c, 10 + ((i * 71) % 580), 362 + ((i * 29) % 44), 2.2, i % 3 ? 'rgba(255,255,255,.85)' : 'rgba(255,214,90,.9)');
  };
  add(536, 62, 36, (c, alt) => { // sun behind cloud: changed form cloud covers it
    circ(c, 536, 62, 27, '#ffd23e');
    c.strokeStyle = '#ffb84d'; c.lineCap = 'round';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.2;
      line(c, 536 + Math.cos(a) * 33, 62 + Math.sin(a) * 33, 536 + Math.cos(a) * 42, 62 + Math.sin(a) * 42, '#ffb84d', 4);
    }
    if (alt) drawCloud(c, 536, 66, 0.72, 'rgba(255,255,255,.96)', false);
  });
  add(128, 64, 42, (c, alt) => drawCloud(c, 128, 64, 0.9, 'rgba(255,255,255,.95)', alt));
  add(330, 96, 38, (c, alt) => drawCloud(c, 330, 96, 0.74, 'rgba(255,255,255,.92)', alt));
  add(222, 150, 24, (c, alt) => drawBird(c, 222, 150, 0.95, '#46617e', alt));
  add(420, 140, 24, (c, alt) => drawBird(c, 420, 140, 0.8, '#46617e', alt));
  // clock tower, centre back
  add(300, 238, 58, (c, alt) => {
    rr(c, 272, 196, 56, 168, 4); c.fillStyle = '#e8dcc0'; c.fill();
    c.fillStyle = 'rgba(0,0,0,.1)'; c.fillRect(272, 336, 56, 28);
    poly(c, [[262, 198], [300, 146], [338, 198]], '#546e8e');
    line(c, 300, 146, 300, 128, '#546e8e', 3.4);
    circ(c, 300, 236, 23, '#fdf8ea');
    c.strokeStyle = '#6e5a3a'; c.lineWidth = 3.4; c.beginPath(); c.arc(300, 236, 23, 0, Math.PI * 2); c.stroke();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      line(c, 300 + Math.cos(a) * 18, 236 + Math.sin(a) * 18, 300 + Math.cos(a) * 21, 236 + Math.sin(a) * 21, '#6e5a3a', 2);
    }
    // hands: changed form tells a different time
    line(c, 300, 236, 300 + (alt ? -11 : 9), 236 + (alt ? 8 : -8), '#33415f', 3.6);
    line(c, 300, 236, 300 + (alt ? 4 : -3), 236 + (alt ? 15 : -16), '#33415f', 2.8);
    circ(c, 300, 236, 3, '#c24b4b');
    drawWindow(c, 300, 292, 20, 30, false, false);
    rr(c, 287, 322, 26, 42, 12); c.fillStyle = '#6e4430'; c.fill();
  });
  add(300, 122, 24, (c, alt) => { // tower flag: changed colour
    poly(c, [[300, 128], [300, 110], [326, 116], [300, 122]], alt ? '#2f9e8f' : '#e5484d');
    void c;
  });
  // pine trees flanking
  const pine = (x, base, s, altFruit) => add(x, base - 70 * s, 46 * s, (c, alt) => {
    rr(c, x - 6 * s, base - 26 * s, 12 * s, 26 * s, 3); c.fillStyle = '#6b4a2f'; c.fill();
    const tiers = [[64, 0], [50, 44], [36, 84], [22, 118]];
    tiers.forEach(([w, up], i) => {
      poly(c, [[x - w * s, base - 18 * s - up * s], [x, base - 66 * s - up * s], [x + w * s, base - 18 * s - up * s]],
           i % 2 ? '#3c7350' : '#2f6244');
    });
    if (altFruit) {
      const col = alt ? '#ffd23e' : '#e5484d'; // changed: bauble colour
      for (const [ox, oy] of [[-30, -52], [24, -66], [-14, -96], [16, -112], [0, -140], [34, -40], [-38, -34]])
        circ(c, x + ox * s, base + oy * s, 5 * s, col);
      drawStar(c, x, base - 168 * s, 11 * s, '#ffd23e', false);
    }
  });
  pine(52, 392, 1.0, true);
  pine(556, 396, 0.92, true);
  pine(150, 372, 0.66, false);
  pine(458, 374, 0.7, false);
  // market stalls
  const stall = (x, base, w, stripe, goods) => {
    add(x + w / 2, base - 62, w / 2 + 6, (c, alt) => {
      // counter + posts
      rr(c, x, base - 52, w, 52, 4); c.fillStyle = '#96683a'; c.fill();
      c.fillStyle = 'rgba(0,0,0,.16)'; c.fillRect(x, base - 14, w, 14);
      line(c, x + 8, base - 52, x + 8, base - 118, '#6b4a2f', 5);
      line(c, x + w - 8, base - 52, x + w - 8, base - 118, '#6b4a2f', 5);
      // striped canopy: changed form swaps stripe colour
      for (let i = 0; i < 7; i++) {
        c.fillStyle = i % 2 ? '#fdf6e3' : (alt ? '#7a4fa3' : stripe);
        const sx = x - 10 + i * ((w + 20) / 7);
        poly(c, [[sx, base - 116], [sx + (w + 20) / 7, base - 116],
                 [sx + (w + 20) / 7 - 4, base - 140], [sx + 4, base - 140]], c.fillStyle);
        circ(c, sx + (w + 20) / 14, base - 114, 6.4, c.fillStyle);
      }
      rr(c, x + 6, base - 62, w - 12, 12, 4); c.fillStyle = '#b98a58'; c.fill();
    });
    add(x + w / 2, base - 74, 34, (c, alt) => goods(c, x + w / 2, base - 62, alt));
  };
  stall(96, 452, 132, '#c24b4b', (c, cx, top, alt) => { // fruit pyramids; changed: oranges become lemons-green
    const piles = [[-38, '#e5484d'], [0, alt ? '#9ec24b' : '#ff9d3c'], [38, '#c25ba8']];
    for (const [ox, col] of piles) {
      for (const [dx, dy] of [[-14, 0], [0, 0], [14, 0], [-7, -11], [7, -11], [0, -21]]) {
        circ(c, cx + ox + dx, top - 6 + dy, 8, col);
        circ(c, cx + ox + dx - 2.4, top - 9 + dy, 2, 'rgba(255,255,255,.65)');
      }
    }
  });
  stall(372, 452, 132, '#2f9e8f', (c, cx, top, alt) => { // cakes & jars; changed: top cake loses its cherry
    for (const [ox, col] of [[-40, '#f2a7bb'], [0, '#fdf6e3'], [40, '#a9714b']]) {
      rr(c, cx + ox - 17, top - 20, 34, 20, 4); c.fillStyle = col; c.fill();
      rr(c, cx + ox - 17, top - 20, 34, 7, 3); c.fillStyle = 'rgba(255,255,255,.75)'; c.fill();
      if (!(alt && ox === 0)) { circ(c, cx + ox, top - 25, 5.4, '#d64541'); line(c, cx + ox, top - 29, cx + ox + 4, top - 34, '#5d4028', 1.8); }
    }
  });
  // centre fountain between stalls
  add(300, 420, 46, (c, alt) => {
    ell(c, 300, 442, 52, 15, '#9db4c6');
    ell(c, 300, 438, 46, 12, '#7ec8e8');
    rr(c, 293, 392, 14, 46, 4); c.fillStyle = '#b9c9d8'; c.fill();
    ell(c, 300, 394, 27, 8, '#9db4c6');
    ell(c, 300, 391, 22, 6.4, '#a8dcf2');
    circ(c, 300, 376, 8, '#b9c9d8');
    c.strokeStyle = 'rgba(190,230,250,.9)'; c.lineWidth = 2.6; c.lineCap = 'round';
    const jets = alt ? [-30, 30] : [-36, -18, 0, 18, 36]; // changed: fewer jets
    for (const dx of jets) {
      c.beginPath(); c.moveTo(300, 372);
      c.quadraticCurveTo(300 + dx * 0.7, 384, 300 + dx, 436); c.stroke();
    }
    if (!alt) { circ(c, 282, 436, 3.4, '#ffd23e'); circ(c, 318, 440, 3.4, '#ffd23e'); }
  });
  add(300, 330, 56, (c, alt) => drawBunting(c, 120, 300, 480, 300, 26, ['#e5484d', '#ffd23e', '#2f9e8f', '#3f7fbf', '#c25ba8'], alt));
  add(196, 300, 40, (c, alt) => drawBunting(c, 96, 272, 300, 262, 18, ['#ff9d5c', '#fdf6e3', '#7dd8a8'], alt));
  // people, animals, clutter
  add(252, 462, 32, (c, alt) => drawPerson(c, 252, 486, 1.0, '#c24b6e', '#fdf6e3', alt));
  add(356, 466, 30, (c, alt) => drawPerson(c, 356, 488, 0.9, '#3f6d8e', '#ffd23e', alt));
  add(120, 486, 28, (c, alt) => drawCat(c, 112, 492, 0.95, '#5a5a6e', alt));
  add(486, 480, 32, (c, alt) => { // dog: changed form loses its bandana
    ell(c, 486, 482, 22, 12, '#c98d4b');
    circ(c, 508, 470, 11, '#c98d4b');
    ell(c, 502, 462, 5, 9, '#8a5a34');
    ell(c, 518, 474, 7, 5, '#e8c49a');
    circ(c, 524, 472, 3, '#26222e'); circ(c, 510, 467, 2, '#26222e');
    c.strokeStyle = '#c98d4b'; c.lineWidth = 5; c.lineCap = 'round';
    c.beginPath(); c.moveTo(466, 476); c.quadraticCurveTo(452, 464, 456, 452); c.stroke();
    for (const ox of [-14, 12]) line(c, 486 + ox, 490, 486 + ox, 498, '#b57a3e', 5.4);
    if (!alt) poly(c, [[496, 478], [512, 478], [504, 490]], '#e5484d');
    circ(c, 478, 478, 6, 'rgba(255,255,255,.55)');
  });
  add(60, 452, 26, (c, alt) => drawBalloon(c, 60, 420, 0.95, '#e5484d', alt));
  add(540, 446, 26, (c, alt) => drawBalloon(c, 540, 414, 0.9, '#3f7fbf', alt));
  add(168, 482, 26, (c, alt) => drawFlowers(c, 168, 494, 0.9, ['#e5484d', '#ffd23e', '#c25ba8'], alt));
  add(432, 484, 26, (c, alt) => drawFlowers(c, 432, 496, 0.85, ['#8fd8ff', '#fdf6e3', '#ff9d5c'], alt));
  add(24, 486, 26, (c, alt) => drawBarrel(c, 24, 498, 0.85, alt));
  add(578, 488, 26, (c, alt) => drawCrate(c, 578, 498, 0.82, alt));
  add(210, 404, 30, (c, alt) => { // signpost: changed form arrows swap direction
    line(c, 210, 436, 210, 378, '#6b4a2f', 6);
    circ(c, 210, 374, 6, '#8a5a34');
    const dir = alt ? -1 : 1;
    poly(c, [[210, 386], [210 + 52 * dir, 386], [210 + 62 * dir, 395], [210 + 52 * dir, 404], [210, 404]], '#fdf6e3');
    text(c, 'MARKET', 210 + 27 * dir, 396, 11.5, '#6e4430');
    poly(c, [[210, 410], [210 - 48 * dir, 410], [210 - 58 * dir, 419], [210 - 48 * dir, 428], [210, 428]], '#f2e3c2');
    text(c, 'LAKE', 210 - 25 * dir, 420, 11.5, '#6e4430');
  });
  void rng;
  return { name: 'Alpine Market', sub: 'Stalls, a fountain and nine sneaky changes', diffs: 9, time: 180, bg, objs };
}

export const LEVELS = [levelLane, levelHarbor, levelMarket];
