// All of the room is drawn with canvas paths: no images, no fonts to load.
// The scene is one frame of a clockmaker's workshop at night, lit by a desk
// lamp and a rainy moonlit window, with the three-lock door on the right.
export const W = 1280;
export const H = 720;

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function grad(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [at, color] of stops) g.addColorStop(at, color);
  return g;
}

function shadow(ctx, x, y, w, alpha = 0.32) {
  ctx.save();
  ctx.fillStyle = `rgba(0,0,0,${alpha})`;
  ctx.beginPath();
  ctx.ellipse(x, y, w / 2, w / 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawSymbol(ctx, symbol, x, y, size, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(2, size / 9);
  ctx.lineCap = 'round';
  if (symbol === 'sun') {
    ctx.beginPath(); ctx.arc(0, 0, size * 0.34, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * size * 0.48, Math.sin(a) * size * 0.48);
      ctx.lineTo(Math.cos(a) * size * 0.72, Math.sin(a) * size * 0.72);
      ctx.stroke();
    }
  } else if (symbol === 'moon') {
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.55, Math.PI * 0.32, Math.PI * 1.68);
    ctx.arc(size * 0.34, 0, size * 0.44, Math.PI * 1.55, Math.PI * 0.45, true);
    ctx.closePath(); ctx.fill();
  } else if (symbol === 'star') {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i / 10) * Math.PI * 2;
      const rad = i % 2 === 0 ? size * 0.68 : size * 0.3;
      const px = Math.cos(a) * rad, py = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill();
  } else if (symbol === 'gear') {
    for (let i = 0; i < 8; i++) {
      ctx.save();
      ctx.rotate((i / 8) * Math.PI * 2);
      ctx.fillRect(-size * 0.11, -size * 0.72, size * 0.22, size * 0.3);
      ctx.restore();
    }
    ctx.beginPath(); ctx.arc(0, 0, size * 0.52, 0, Math.PI * 2); ctx.fill();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath(); ctx.arc(0, 0, size * 0.22, 0, Math.PI * 2); ctx.fill();
  } else if (symbol === 'key') {
    ctx.beginPath(); ctx.arc(-size * 0.34, 0, size * 0.3, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-size * 0.08, 0); ctx.lineTo(size * 0.66, 0);
    ctx.moveTo(size * 0.42, 0); ctx.lineTo(size * 0.42, size * 0.34);
    ctx.moveTo(size * 0.66, 0); ctx.lineTo(size * 0.66, size * 0.44);
    ctx.stroke();
  }
  ctx.restore();
}

function drawWallsAndFloor(ctx) {
  ctx.fillStyle = grad(ctx, 0, 0, 0, H, [[0, '#171a26'], [1, '#0d0f16']]);
  ctx.fillRect(0, 0, W, H);
  // Back wall with a warm pool of lamplight in the middle.
  ctx.fillStyle = grad(ctx, 0, 54, 0, 510, [[0, '#3d3a4d'], [0.7, '#33304a'], [1, '#2a2740']]);
  ctx.fillRect(56, 54, 1168, 456);
  const lampGlow = ctx.createRadialGradient(760, 330, 40, 760, 330, 560);
  lampGlow.addColorStop(0, 'rgba(255,190,110,0.30)');
  lampGlow.addColorStop(1, 'rgba(255,190,110,0)');
  ctx.fillStyle = lampGlow;
  ctx.fillRect(56, 54, 1168, 456);
  // Wallpaper stripes and wainscot panels.
  ctx.fillStyle = 'rgba(255,255,255,0.035)';
  for (let x = 86; x < 1224; x += 46) ctx.fillRect(x, 54, 16, 330);
  ctx.fillStyle = '#241f33';
  ctx.fillRect(56, 384, 1168, 126);
  ctx.strokeStyle = 'rgba(214,178,120,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(56, 384); ctx.lineTo(1224, 384); ctx.stroke();
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  for (let x = 84; x < 1200; x += 132) { rr(ctx, x, 402, 104, 88, 4); ctx.stroke(); }
  // Side walls in perspective.
  ctx.fillStyle = '#221e31';
  ctx.beginPath(); ctx.moveTo(0, 54); ctx.lineTo(56, 54); ctx.lineTo(56, 510); ctx.lineTo(0, 620); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#1e1a2c';
  ctx.beginPath(); ctx.moveTo(1280, 54); ctx.lineTo(1224, 54); ctx.lineTo(1224, 510); ctx.lineTo(1280, 620); ctx.closePath(); ctx.fill();
  // Floorboards running toward the viewer.
  ctx.fillStyle = grad(ctx, 0, 510, 0, 620, [[0, '#4a3423'], [1, '#2e1f14']]);
  ctx.beginPath(); ctx.moveTo(56, 510); ctx.lineTo(1224, 510); ctx.lineTo(1280, 620); ctx.lineTo(0, 620); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.4)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 14; i++) {
    const topX = 56 + i * (1168 / 14);
    const botX = i * (1280 / 14);
    ctx.beginPath(); ctx.moveTo(topX, 510); ctx.lineTo(botX, 620); ctx.stroke();
  }
  for (const [y, a] of [[536, 0.25], [568, 0.3], [600, 0.35]]) {
    ctx.strokeStyle = `rgba(0,0,0,${a})`;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1280, y); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,205,140,0.07)';
  ctx.beginPath(); ctx.ellipse(740, 562, 330, 44, 0, 0, Math.PI * 2); ctx.fill();
}

function drawRug(ctx) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(430, 528); ctx.lineTo(900, 528); ctx.lineTo(968, 612); ctx.lineTo(356, 612);
  ctx.closePath();
  ctx.fillStyle = '#5d2436';
  ctx.fill();
  ctx.clip();
  ctx.fillStyle = '#6e2b40';
  ctx.beginPath();
  ctx.moveTo(452, 538); ctx.lineTo(880, 538); ctx.lineTo(932, 602); ctx.lineTo(396, 602);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(232,197,132,0.75)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(452, 538); ctx.lineTo(880, 538); ctx.lineTo(932, 602); ctx.lineTo(396, 602);
  ctx.closePath(); ctx.stroke();
  // The rug's border repeats a little sky: moon, star, sun. In plain sight.
  const seq = ['moon', 'star', 'sun'];
  for (let i = 0; i < 9; i++) {
    drawSymbol(ctx, seq[i % 3], 492 + i * 44, 572, 17, 'rgba(240,214,150,0.9)');
  }
  ctx.restore();
}

function drawWindow(ctx, t) {
  const x = 286, y = 96, w = 172, h = 232;
  shadow(ctx, x + w / 2, 510, w + 30, 0.2);
  ctx.fillStyle = '#191423';
  rr(ctx, x - 10, y - 10, w + 20, h + 20, 8); ctx.fill();
  const sky = grad(ctx, 0, y, 0, y + h, [[0, '#101c3d'], [0.65, '#1d2c55'], [1, '#2c3d66']]);
  ctx.fillStyle = sky;
  ctx.fillRect(x, y, w, h);
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  // Moon and rooftops.
  ctx.fillStyle = '#f4ead2';
  ctx.beginPath(); ctx.arc(x + 126, y + 52, 24, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(244,234,210,0.18)';
  ctx.beginPath(); ctx.arc(x + 126, y + 52, 40, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#0c1226';
  ctx.beginPath();
  ctx.moveTo(x, y + h); ctx.lineTo(x, y + 188); ctx.lineTo(x + 46, y + 160);
  ctx.lineTo(x + 88, y + 188); ctx.lineTo(x + 124, y + 168); ctx.lineTo(x + w, y + 196);
  ctx.lineTo(x + w, y + h); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd98a';
  for (const [wx, wy] of [[24, 202], [66, 206], [112, 198], [146, 210]]) ctx.fillRect(x + wx, y + wy, 7, 9);
  // Rain streaks, drifting with time.
  ctx.strokeStyle = 'rgba(190,215,255,0.5)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 46; i++) {
    const rx = x + ((i * 53 + t * 130) % (w + 30)) - 15;
    const ry = y + ((i * 97 + t * 340) % (h + 24)) - 12;
    ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 5, ry + 15); ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = '#3a2c1e';
  ctx.lineWidth = 9;
  ctx.strokeRect(x, y, w, h);
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w / 2, y + h);
  ctx.moveTo(x, y + h / 2); ctx.lineTo(x + w, y + h / 2);
  ctx.stroke();
  ctx.fillStyle = '#2c2117';
  ctx.fillRect(x - 16, y + h + 8, w + 32, 12);
}

const BOOK_COLORS = ['#7a2e35', '#27536b', '#2e6b4f', '#8a6a2a', '#4a3568', '#94502e', '#31556e', '#6b2e4f'];

function drawBookshelf(ctx, state) {
  const x = 84, y = 118, w = 168, h = 392;
  shadow(ctx, x + w / 2, 514, w + 24);
  ctx.fillStyle = grad(ctx, x, 0, x + w, 0, [[0, '#4a3120'], [0.5, '#5c3d27'], [1, '#3c2817']]);
  rr(ctx, x, y, w, h, 5); ctx.fill();
  ctx.fillStyle = '#241708';
  ctx.fillRect(x + 12, y + 12, w - 24, h - 24);
  for (let shelf = 0; shelf < 4; shelf++) {
    const sy = y + 22 + shelf * 94;
    let bx = x + 20;
    for (let i = 0; i < 9 && bx < x + w - 34; i++) {
      const bw = 13 + ((shelf * 7 + i * 5) % 9);
      const bh = 58 + ((shelf * 11 + i * 7) % 20);
      ctx.fillStyle = BOOK_COLORS[(shelf * 3 + i) % BOOK_COLORS.length];
      ctx.fillRect(bx, sy + 74 - bh, bw, bh);
      ctx.fillStyle = 'rgba(240,214,150,0.75)';
      ctx.fillRect(bx + 2, sy + 74 - bh + 8, bw - 4, 2.5);
      ctx.fillRect(bx + 2, sy + 74 - bh + 15, bw - 4, 2.5);
      bx += bw + 3;
    }
    ctx.fillStyle = '#5c3d27';
    ctx.fillRect(x + 10, sy + 74, w - 20, 9);
  }
  // A pocket watch glints on the third shelf until it is taken.
  if (!state.watchTaken) {
    const gx = x + 118, gy = y + 22 + 2 * 94 + 52;
    ctx.strokeStyle = '#e8c87a';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(gx, gy, 15, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#f6ecd4';
    ctx.beginPath(); ctx.arc(gx, gy, 12.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + 6, gy - 7);
    ctx.moveTo(gx, gy); ctx.lineTo(gx - 8, gy + 2); ctx.stroke();
  }
}

function drawPainting(ctx, state) {
  const x = 496, y = 104, w = 196, h = 146;
  ctx.save();
  if (state.paintingTilted) {
    ctx.translate(x + w / 2, y + 8);
    ctx.rotate(-0.045);
    ctx.translate(-(x + w / 2), -(y + 8));
  }
  ctx.fillStyle = grad(ctx, x, y, x + w, y + h, [[0, '#a87f3d'], [0.5, '#c9a254'], [1, '#8a652c']]);
  rr(ctx, x - 9, y - 9, w + 18, h + 18, 4); ctx.fill();
  // A lighthouse under a stacked sky: moon over star over sun.
  ctx.fillStyle = grad(ctx, 0, y, 0, y + h, [[0, '#1a2b52'], [0.55, '#31507e'], [0.78, '#7d86a3'], [1, '#274b63']]);
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#16324a';
  ctx.fillRect(x, y + h - 34, w, 34);
  ctx.strokeStyle = 'rgba(220,240,255,0.55)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.moveTo(x + 12 + i * 8, y + h - 24 + i * 5);
    ctx.quadraticCurveTo(x + 60 + i * 8, y + h - 30 + i * 5, x + 116 + i * 8, y + h - 24 + i * 5);
    ctx.stroke();
  }
  drawSymbol(ctx, 'moon', x + 42, y + 30, 21, '#f4ead2');
  drawSymbol(ctx, 'star', x + 42, y + 68, 17, '#ffe9a8');
  drawSymbol(ctx, 'sun', x + 42, y + 104, 18, '#ffb45e');
  // Lighthouse on the right.
  ctx.fillStyle = '#e8e2d2';
  ctx.beginPath();
  ctx.moveTo(x + 146, y + h - 30); ctx.lineTo(x + 152, y + 52); ctx.lineTo(x + 168, y + 52); ctx.lineTo(x + 176, y + h - 30);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a63a3a';
  ctx.fillRect(x + 150, y + 74, 21, 13);
  ctx.fillRect(x + 148, y + 98, 24, 13);
  ctx.fillStyle = '#2b2b33';
  ctx.fillRect(x + 150, y + 40, 20, 13);
  ctx.beginPath(); ctx.moveTo(x + 147, y + 40); ctx.lineTo(x + 160, y + 28); ctx.lineTo(x + 173, y + 40); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath(); ctx.arc(x + 160, y + 46, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,233,168,0.20)';
  ctx.beginPath(); ctx.moveTo(x + 160, y + 46); ctx.lineTo(x + 84, y + 22); ctx.lineTo(x + 88, y + 66); ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawClock(ctx, t) {
  const x = 726, y = 92, w = 104, h = 418;
  shadow(ctx, x + w / 2, 514, w + 26);
  ctx.fillStyle = grad(ctx, x, 0, x + w, 0, [[0, '#4a3120'], [0.5, '#65452b'], [1, '#3c2817']]);
  rr(ctx, x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(232,200,122,0.5)';
  ctx.lineWidth = 2;
  rr(ctx, x + 7, y + 7, w - 14, h - 14, 8); ctx.stroke();
  // Face, stopped at 8:17.
  const cx = x + w / 2, cy = y + 66;
  ctx.fillStyle = '#f2e7cd';
  ctx.beginPath(); ctx.arc(cx, cy, 42, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a652c';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(cx, cy, 42, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#33303a';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const numerals = ['XII', 'III', 'VI', 'IX'];
  const spots = [[0, -31], [31, 0], [0, 31], [-31, 0]];
  numerals.forEach((n, i) => ctx.fillText(n, cx + spots[i][0], cy + spots[i][1]));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(cx + Math.sin(a) * 36, cy - Math.cos(a) * 36, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  const hourA = ((8 + 17 / 60) / 12) * Math.PI * 2;
  const minA = (17 / 60) * Math.PI * 2;
  ctx.strokeStyle = '#26242e';
  ctx.lineCap = 'round';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.sin(hourA) * 23, cy - Math.cos(hourA) * 23); ctx.stroke();
  ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.sin(minA) * 33, cy - Math.cos(minA) * 33); ctx.stroke();
  ctx.fillStyle = '#8a652c';
  ctx.beginPath(); ctx.arc(cx, cy, 4.5, 0, Math.PI * 2); ctx.fill();
  // Glass trunk and a pendulum that still swings, slowly.
  ctx.fillStyle = 'rgba(16,14,24,0.85)';
  rr(ctx, x + 18, y + 128, w - 36, 238, 6); ctx.fill();
  ctx.strokeStyle = 'rgba(200,220,255,0.28)';
  ctx.lineWidth = 2;
  rr(ctx, x + 18, y + 128, w - 36, 238, 6); ctx.stroke();
  const swing = Math.sin(t * 1.5) * 0.16;
  const px = cx + Math.sin(swing) * 196;
  const py = y + 142 + Math.cos(swing) * 196;
  ctx.strokeStyle = '#c9a254';
  ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.moveTo(cx, y + 142); ctx.lineTo(px, py); ctx.stroke();
  ctx.fillStyle = grad(ctx, px - 17, py - 17, px + 17, py + 17, [[0, '#e8c87a'], [1, '#9a742f']]);
  ctx.beginPath(); ctx.arc(px, py, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3c2817';
  ctx.fillRect(x + 10, y + h - 34, w - 20, 24);
}

function drawDesk(ctx, state, t) {
  const x = 452, y = 408, w = 262;
  shadow(ctx, x + w / 2, 516, w + 40);
  // Legs and body.
  ctx.fillStyle = '#3c2817';
  ctx.fillRect(x + 14, y + 52, 16, 58);
  ctx.fillRect(x + w - 30, y + 52, 16, 58);
  ctx.fillStyle = grad(ctx, x, y, x, y + 70, [[0, '#6b4a2e'], [1, '#4a3120']]);
  rr(ctx, x, y, w, 66, 5); ctx.fill();
  ctx.fillStyle = '#7d5836';
  rr(ctx, x - 8, y - 12, w + 16, 18, 5); ctx.fill();
  // Drawer front: screwed shut, then open with the key inside.
  const dx = x + 128, dy = y + 14, dw = 112, dh = 42;
  ctx.fillStyle = '#54381f';
  rr(ctx, dx, dy, dw, dh, 4); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.55)';
  ctx.lineWidth = 2;
  rr(ctx, dx, dy, dw, dh, 4); ctx.stroke();
  if (!state.drawerOpen) {
    ctx.fillStyle = '#c9ccd6';
    for (const [sx, sy] of [[dx + 9, dy + 9], [dx + dw - 9, dy + 9], [dx + 9, dy + dh - 9], [dx + dw - 9, dy + dh - 9]]) {
      ctx.beginPath(); ctx.arc(sx, sy, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#5a5e6b';
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(sx - 3, sy); ctx.lineTo(sx + 3, sy); ctx.stroke();
    }
    ctx.fillStyle = '#e8c87a';
    ctx.beginPath(); ctx.arc(dx + dw / 2, dy + dh / 2, 6, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = '#1c1208';
    rr(ctx, dx + 4, dy + 4, dw - 8, dh - 8, 3); ctx.fill();
    if (!state.keyTaken) drawSymbol(ctx, 'key', dx + dw / 2, dy + dh / 2, 26, '#f0cd72');
    ctx.fillStyle = '#6b4a2e';
    ctx.fillRect(dx - 6, dy + dh - 4, dw + 12, 10);
  }
  // Papers, an inkwell and the note on top.
  ctx.save();
  ctx.translate(x + 52, y - 16);
  ctx.rotate(-0.06);
  ctx.fillStyle = '#e9dfc8';
  ctx.fillRect(-38, -8, 76, 22);
  ctx.strokeStyle = 'rgba(70,60,50,0.6)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.moveTo(-30, -2 + i * 6); ctx.lineTo(28 - i * 9, -2 + i * 6); ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = '#23232e';
  rr(ctx, x + 104, y - 26, 17, 15, 3); ctx.fill();
  // Desk lamp with a flickering warm cone.
  const lx = x + 216, ly = y - 12;
  const flicker = 0.9 + Math.sin(t * 11) * 0.03 + Math.sin(t * 23.7) * 0.02;
  const cone = ctx.createRadialGradient(lx - 8, ly - 66, 8, lx - 8, ly - 66, 190 * flicker);
  cone.addColorStop(0, 'rgba(255,205,130,0.5)');
  cone.addColorStop(1, 'rgba(255,205,130,0)');
  ctx.fillStyle = cone;
  ctx.beginPath(); ctx.arc(lx - 8, ly - 66, 190 * flicker, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#2b2b33';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx + 4, ly - 46); ctx.lineTo(lx - 14, ly - 66); ctx.stroke();
  ctx.fillStyle = '#2e6b4f';
  ctx.beginPath();
  ctx.moveTo(lx - 34, ly - 56); ctx.lineTo(lx + 8, ly - 84); ctx.lineTo(lx + 18, ly - 64); ctx.lineTo(lx - 18, ly - 42);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffe2a8';
  ctx.beginPath(); ctx.arc(lx - 12, ly - 58, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2b2b33';
  ctx.beginPath(); ctx.ellipse(lx, ly + 2, 22, 6, 0, 0, Math.PI * 2); ctx.fill();
  // A cold cup of tea.
  ctx.fillStyle = '#d8d2c2';
  rr(ctx, x + 150, y - 24, 26, 15, 4); ctx.fill();
  ctx.strokeStyle = '#d8d2c2';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(x + 179, y - 17, 6, -1.1, 1.1); ctx.stroke();
}

function drawPlant(ctx, state) {
  const x = 884, y = 510;
  shadow(ctx, x, y + 4, 96);
  ctx.fillStyle = grad(ctx, x - 34, 0, x + 34, 0, [[0, '#8a4a34'], [0.5, '#a85c40'], [1, '#743c2a']]);
  ctx.beginPath();
  ctx.moveTo(x - 36, y - 58); ctx.lineTo(x + 36, y - 58); ctx.lineTo(x + 27, y); ctx.lineTo(x - 27, y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5d3120';
  ctx.fillRect(x - 39, y - 68, 78, 13);
  ctx.fillStyle = '#2c1c10';
  ctx.beginPath(); ctx.ellipse(x, y - 62, 33, 6, 0, 0, Math.PI * 2); ctx.fill();
  // Leaves.
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI / 2 + (i - 4) * 0.34;
    const len = 74 + (i % 3) * 22;
    const tipX = x + Math.cos(a) * len;
    const tipY = y - 62 + Math.sin(a) * len;
    ctx.strokeStyle = i % 2 ? '#2e6b4f' : '#37936a';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y - 62);
    ctx.quadraticCurveTo(x + Math.cos(a) * len * 0.6, y - 62 + Math.sin(a) * len * 0.75 - 12, tipX, tipY);
    ctx.stroke();
  }
  if (!state.screwdriverTaken) {
    // A screwdriver handle pokes out of the soil.
    ctx.save();
    ctx.translate(x + 22, y - 78);
    ctx.rotate(0.5);
    ctx.fillStyle = '#c0392b';
    rr(ctx, -6, -26, 12, 30, 5); ctx.fill();
    ctx.fillStyle = '#c9ccd6';
    ctx.fillRect(-2.5, 2, 5, 16);
    ctx.restore();
  }
}

function drawCalendar(ctx) {
  const x = 866, y = 118, w = 84, h = 104;
  ctx.fillStyle = '#e9dfc8';
  rr(ctx, x, y, w, h, 3); ctx.fill();
  ctx.fillStyle = '#a63a3a';
  ctx.fillRect(x, y, w, 24);
  ctx.fillStyle = '#fff6e6';
  ctx.font = 'bold 14px Georgia, serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('DECEMBER', x + w / 2, y + 13);
  ctx.fillStyle = '#4a4238';
  ctx.font = '11px Georgia, serif';
  let day = 1;
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 7 && day <= 31; col++, day++) {
      const cx = x + 11 + col * 10.5;
      const cy = y + 38 + row * 13.5;
      if (day === 17) {
        ctx.strokeStyle = '#c0392b';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(cx, cy, 7.5, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.fillText(String(day), cx, cy);
    }
  }
}

function drawDoor(ctx, state, t) {
  const x = 992, y = 108, w = 196, h = 402;
  shadow(ctx, x + w / 2, 514, w + 30);
  // Frame.
  ctx.fillStyle = '#2c2117';
  rr(ctx, x - 14, y - 14, w + 28, h + 14, 6); ctx.fill();
  if (state.escaped) {
    // Dawn beyond the open door.
    const dawn = grad(ctx, 0, y, 0, y + h, [[0, '#f7c873'], [0.55, '#f2a65e'], [1, '#c96f4a']]);
    ctx.fillStyle = dawn;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#fff3cf';
    ctx.beginPath(); ctx.arc(x + w / 2, y + 250, 46, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(90,50,60,0.85)';
    ctx.beginPath();
    ctx.moveTo(x, y + h); ctx.lineTo(x, y + 318); ctx.lineTo(x + 62, y + 282);
    ctx.lineTo(x + 118, y + 322); ctx.lineTo(x + 156, y + 296); ctx.lineTo(x + w, y + 330);
    ctx.lineTo(x + w, y + h); ctx.closePath(); ctx.fill();
    const spill = ctx.createLinearGradient(x, 510, x - 260, 620);
    spill.addColorStop(0, 'rgba(255,190,110,0.4)');
    spill.addColorStop(1, 'rgba(255,190,110,0)');
    ctx.fillStyle = spill;
    ctx.beginPath();
    ctx.moveTo(x, 510); ctx.lineTo(x + w, 510); ctx.lineTo(x + w + 60, 620); ctx.lineTo(x - 280, 620);
    ctx.closePath(); ctx.fill();
    // The door itself, swung toward the viewer.
    ctx.fillStyle = grad(ctx, x - 92, 0, x, 0, [[0, '#3c2817'], [1, '#5c3d27']]);
    ctx.beginPath();
    ctx.moveTo(x, y); ctx.lineTo(x - 92, y + 42); ctx.lineTo(x - 92, y + h - 26); ctx.lineTo(x, y + h);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.5)';
    ctx.lineWidth = 2;
    ctx.stroke();
    return;
  }
  // Closed door with panels.
  ctx.fillStyle = grad(ctx, x, 0, x + w, 0, [[0, '#5c3d27'], [0.5, '#6b4a2e'], [1, '#4a3120']]);
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(0,0,0,0.5)';
  ctx.lineWidth = 3;
  for (const py of [y + 24, y + 150, y + 276]) {
    rr(ctx, x + 22, py, w - 44, 104, 5); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,220,170,0.14)';
    rr(ctx, x + 27, py + 5, w - 54, 94, 4); ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,0.5)';
  }
  // Light under the door.
  ctx.fillStyle = 'rgba(255,205,130,0.55)';
  ctx.fillRect(x + 4, y + h - 4, w - 8, 3);

  // Lock 1: chain and brass padlock across the middle.
  if (!state.padlockOpen) {
    ctx.strokeStyle = '#8d929f';
    ctx.lineWidth = 5;
    for (let i = 0; i < 12; i++) {
      const cx = x + 12 + i * 15.5;
      const cy = y + 196 + Math.sin(i / 11 * Math.PI) * 14;
      ctx.beginPath(); ctx.ellipse(cx, cy, 9, 6, i % 2 ? 0.5 : -0.5, 0, Math.PI * 2); ctx.stroke();
    }
    const px = x + w / 2, py = y + 232;
    ctx.strokeStyle = '#c9ccd6';
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(px, py - 16, 17, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = grad(ctx, px - 26, py, px + 26, py + 48, [[0, '#e8c87a'], [1, '#9a742f']]);
    rr(ctx, px - 27, py - 14, 54, 50, 8); ctx.fill();
    ctx.fillStyle = '#3a2c12';
    ctx.beginPath(); ctx.arc(px, py + 6, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(px - 3, py + 6, 6, 13);
  } else {
    ctx.fillStyle = 'rgba(120,230,160,0.9)';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('✓ chain off', x + w / 2, y + 214);
  }

  // Lock 2: keypad plate.
  const kx = x + 128, ky = y + 282;
  ctx.fillStyle = '#23232e';
  rr(ctx, kx, ky, 54, 74, 7); ctx.fill();
  ctx.strokeStyle = state.keypadOpen ? '#57c785' : '#c9a254';
  ctx.lineWidth = 2.5;
  rr(ctx, kx, ky, 54, 74, 7); ctx.stroke();
  ctx.fillStyle = state.keypadOpen ? '#9fe8bb' : '#ffd98a';
  ctx.font = 'bold 15px monospace';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(state.keypadOpen ? 'OPEN' : '····', kx + 27, ky + 17);
  ctx.fillStyle = '#3d3d4d';
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
    ctx.beginPath(); ctx.arc(kx + 14 + c * 13, ky + 36 + r * 13, 4.4, 0, Math.PI * 2); ctx.fill();
  }

  // Lock 3: three symbol dials.
  const dialY = y + 66;
  ctx.fillStyle = '#2b2118';
  rr(ctx, x + 34, dialY - 34, w - 68, 68, 10); ctx.fill();
  ctx.strokeStyle = state.dialOpen ? '#57c785' : '#c9a254';
  ctx.lineWidth = 2.5;
  rr(ctx, x + 34, dialY - 34, w - 68, 68, 10); ctx.stroke();
  state.dials.forEach((symbol, i) => {
    const cx = x + 66 + i * 42;
    ctx.fillStyle = '#17141f';
    ctx.beginPath(); ctx.arc(cx, dialY, 19, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#8a652c';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(cx, dialY, 19, 0, Math.PI * 2); ctx.stroke();
    drawSymbol(ctx, symbol, cx, dialY, 15, state.dialOpen ? '#9fe8bb' : '#f0cd72');
  });

  // Handle.
  ctx.fillStyle = '#c9a254';
  ctx.beginPath(); ctx.arc(x + 26, y + 300, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a652c';
  ctx.beginPath(); ctx.arc(x + 26, y + 300, 4.5, 0, Math.PI * 2); ctx.fill();
}

function drawDust(ctx, t) {
  ctx.save();
  for (let i = 0; i < 42; i++) {
    const x = 120 + ((i * 173 + t * (6 + (i % 5))) % 1040);
    const y = 110 + ((i * 211 + Math.sin(t * 0.4 + i) * 18) % 380);
    ctx.fillStyle = `rgba(255,230,190,${0.05 + (i % 4) * 0.025})`;
    ctx.beginPath(); ctx.arc(x, y, 1.6 + (i % 3), 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

export function drawRoom(ctx, state, t) {
  drawWallsAndFloor(ctx);
  drawRug(ctx);
  drawWindow(ctx, t);
  drawBookshelf(ctx, state);
  drawPainting(ctx, state);
  drawCalendar(ctx);
  drawClock(ctx, t);
  drawDesk(ctx, state, t);
  drawPlant(ctx, state);
  drawDoor(ctx, state, t);
  drawDust(ctx, t);
  // Vignette.
  const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(0,0,0,0.42)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, W, H);
}

export function drawItemIcon(ctx, item, x, y, size) {
  if (item === 'screwdriver') {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.7);
    ctx.fillStyle = '#c0392b';
    rr(ctx, -size * 0.16, -size * 0.5, size * 0.32, size * 0.55, size * 0.12); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(-size * 0.16, -size * 0.34, size * 0.32, size * 0.08);
    ctx.fillStyle = '#c9ccd6';
    ctx.fillRect(-size * 0.07, size * 0.05, size * 0.14, size * 0.42);
    ctx.restore();
  } else if (item === 'brass-key') {
    drawSymbol(ctx, 'key', x, y, size * 0.62, '#f0cd72');
  } else if (item === 'pocket-watch') {
    ctx.strokeStyle = '#e8c87a';
    ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(x, y + size * 0.08, size * 0.34, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#f6ecd4';
    ctx.beginPath(); ctx.arc(x, y + size * 0.08, size * 0.29, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x, y + size * 0.08); ctx.lineTo(x + size * 0.13, y - size * 0.08);
    ctx.moveTo(x, y + size * 0.08); ctx.lineTo(x - size * 0.17, y + size * 0.13);
    ctx.stroke();
    ctx.strokeStyle = '#e8c87a';
    ctx.beginPath(); ctx.arc(x, y - size * 0.36, size * 0.11, 0, Math.PI * 2); ctx.stroke();
  } else if (item === 'note') {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.08);
    ctx.fillStyle = '#e9dfc8';
    ctx.fillRect(-size * 0.34, -size * 0.44, size * 0.68, size * 0.88);
    ctx.strokeStyle = 'rgba(70,60,50,0.65)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(-size * 0.24, -size * 0.26 + i * size * 0.17);
      ctx.lineTo(size * (0.24 - i * 0.05), -size * 0.26 + i * size * 0.17);
      ctx.stroke();
    }
    ctx.restore();
  }
}
