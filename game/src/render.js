// All Canvas drawing: abyss backdrop, brass-helmet diver with swinging lantern,
// 11 creature silhouettes, big intent badges, fanned hand, map, reward, logbook.
import { CARD_BY_ID, SCHOOLS, cardText } from './cards.js';
import { intentLabel } from './enemies.js';
import { RELIC_BY_ID } from './relics.js';
import { NODE_TYPES, availableNodes, cardCost } from './state.js';

export const W = 1280, H = 800;
export let hits = [];
let bubbles = Array.from({ length: 70 }, (_, i) => ({
  x: (i * 173) % W, y: (i * 97) % H, r: 1 + (i % 4), s: 0.15 + (i % 5) * 0.08,
}));

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function text(ctx, s, x, y, size, color, align = 'center', bold = true) {
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.font = `${bold ? '700 ' : ''}${size}px "Segoe UI", system-ui, sans-serif`;
  ctx.fillText(s, x, y);
}
function wrap(ctx, s, x, y, maxW, size, color, lh = size * 1.25) {
  ctx.font = `600 ${size}px "Segoe UI", system-ui, sans-serif`;
  const words = s.split(' '); let line = '', yy = y;
  for (const w of words) {
    if (ctx.measureText(line + ' ' + w).width > maxW && line) {
      text(ctx, line, x, yy, size, color); yy += lh; line = w;
    } else line = line ? line + ' ' + w : w;
  }
  if (line) text(ctx, line, x, yy, size, color);
  return yy;
}

export function drawBackground(ctx, t, depth = 0.5) {
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, depth < 0.3 ? '#0d2438' : '#081a2c');
  grad.addColorStop(0.55, '#06111e'); grad.addColorStop(1, '#030910');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
  // light shafts from the surface
  ctx.save(); ctx.globalAlpha = 0.07 * (1 - depth * 0.7);
  for (let i = 0; i < 4; i++) {
    const x = 180 + i * 300 + Math.sin(t * 0.0002 + i) * 30;
    const g2 = ctx.createLinearGradient(x, 0, x + 160, H);
    g2.addColorStop(0, '#bfefff'); g2.addColorStop(1, 'transparent');
    ctx.fillStyle = g2;
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 90, 0);
    ctx.lineTo(x + 260, H); ctx.lineTo(x + 60, H); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  // trench walls + glowing coral silhouettes
  ctx.fillStyle = '#04101c';
  ctx.beginPath(); ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 80) ctx.lineTo(x, H - 46 - Math.abs(Math.sin(x * 0.011)) * 54);
  ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  for (let i = 0; i < 26; i++) {
    const x = (i * 211) % W, y = H - 18 - ((i * 37) % 60);
    ctx.fillStyle = i % 3 ? 'rgba(28,232,200,.5)' : 'rgba(255,143,216,.55)';
    ctx.beginPath(); ctx.arc(x, y, 2.4, 0, 7); ctx.fill();
  }
  // rising bubbles / marine snow
  ctx.fillStyle = 'rgba(190,235,255,.35)';
  for (const b of bubbles) {
    b.y -= b.s; if (b.y < -6) { b.y = H + 6; b.x = (b.x * 7 + 131) % W; }
    ctx.beginPath(); ctx.arc(b.x + Math.sin(t * 0.001 + b.y * 0.02) * 4, b.y, b.r, 0, 7); ctx.fill();
  }
}

function drawTopBar(ctx, g) {
  ctx.fillStyle = 'rgba(3,12,22,.88)'; ctx.fillRect(0, 0, W, 54);
  ctx.fillStyle = '#1ce8c8'; ctx.fillRect(0, 54, W, 2);
  text(ctx, '🏮 TRENCHLIGHT', 18, 28, 21, '#ffb830', 'left');
  const room = Math.max(0, g.row + 1);
  text(ctx, `ROOM ${room}/7 · DEPTH ${room * 900}m`, 300, 28, 17, '#9fd8e8', 'left');
  // HP bar
  rr(ctx, 560, 15, 220, 24, 12); ctx.fillStyle = '#2a0f16'; ctx.fill();
  rr(ctx, 560, 15, 220 * Math.max(0, g.hp / g.maxHp), 24, 12); ctx.fillStyle = '#ff4d5e'; ctx.fill();
  text(ctx, `❤ ${g.hp}/${g.maxHp}`, 670, 28, 16, '#fff');
  text(ctx, `🂠 Deck ${g.deck.length}`, 800, 28, 16, '#cfe8f5', 'left');
  g.relics.forEach((id, i) => {
    const r = RELIC_BY_ID[id];
    text(ctx, r.icon, 920 + i * 34, 28, 20, '#fff');
    hits.push({ x: 904 + i * 34, y: 8, w: 32, h: 40, action: 'relic', id });
  });
  text(ctx, g.muted ? '🔇' : '🔊', 1228, 28, 20, '#fff');
  hits.push({ x: 1206, y: 6, w: 44, h: 44, action: 'mute' });
  if (g.message && g.screen !== 'reward') text(ctx, g.message, W / 2, 76, 17, '#ffe45c');
}

function drawDiver(ctx, x, y, t, block, glare) {
  const bob = Math.sin(t * 0.0016) * 7;
  y += bob;
  // lantern light cone
  const swing = Math.sin(t * 0.0011) * 26;
  const lx = x + 78, ly = y + 26 + swing * 0.4;
  const cone = ctx.createRadialGradient(lx, ly, 8, lx + 190, ly, 360);
  cone.addColorStop(0, 'rgba(255,184,48,.5)'); cone.addColorStop(1, 'rgba(255,184,48,0)');
  ctx.fillStyle = cone;
  ctx.beginPath(); ctx.moveTo(lx, ly);
  ctx.lineTo(lx + 400, ly - 190); ctx.lineTo(lx + 400, ly + 210); ctx.closePath(); ctx.fill();
  // suit body
  ctx.fillStyle = '#35657c';
  rr(ctx, x - 34, y - 6, 68, 104, 26); ctx.fill();
  ctx.fillStyle = '#1b3542'; rr(ctx, x - 34, y + 52, 68, 16, 6); ctx.fill();
  // legs / boots
  ctx.strokeStyle = '#35657c'; ctx.lineWidth = 17; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 14, y + 96); ctx.lineTo(x - 26, y + 148); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 16, y + 96); ctx.lineTo(x + 30, y + 144); ctx.stroke();
  // air hose
  ctx.strokeStyle = 'rgba(160,200,220,.55)'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(x - 8, y - 66);
  ctx.quadraticCurveTo(x - 90, y - 190, x - 60, -20); ctx.stroke();
  // brass helmet
  const hg = ctx.createRadialGradient(x - 14, y - 52, 8, x, y - 38, 52);
  hg.addColorStop(0, '#ffe0a0'); hg.addColorStop(0.6, '#c98f2e'); hg.addColorStop(1, '#7a5214');
  ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(x, y - 38, 47, 0, 7); ctx.fill();
  ctx.fillStyle = '#0a2e3d'; ctx.beginPath(); ctx.arc(x + 12, y - 38, 27, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(140,230,255,.75)'; ctx.beginPath(); ctx.arc(x + 20, y - 48, 9, 0, 7); ctx.fill();
  ctx.fillStyle = '#8a5f18';
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2;
    ctx.beginPath(); ctx.arc(x + Math.cos(a) * 42, y - 38 + Math.sin(a) * 42, 4, 0, 7); ctx.fill(); }
  // arm + lantern
  ctx.strokeStyle = '#35657c'; ctx.lineWidth = 15;
  ctx.beginPath(); ctx.moveTo(x + 28, y + 14); ctx.lineTo(lx - 6, ly - 14); ctx.stroke();
  ctx.save(); ctx.shadowColor = '#ffb830'; ctx.shadowBlur = 34;
  ctx.fillStyle = '#ffb830'; rr(ctx, lx - 13, ly - 16, 26, 34, 7); ctx.fill(); ctx.restore();
  ctx.strokeStyle = '#7a5214'; ctx.lineWidth = 3; rr(ctx, lx - 13, ly - 16, 26, 34, 7); ctx.stroke();
  ctx.fillStyle = '#fff3cf'; ctx.beginPath(); ctx.arc(lx, ly + 1, 7, 0, 7); ctx.fill();
  if (block > 0) {
    ctx.strokeStyle = 'rgba(77,163,255,.8)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, y + 30, 84, 0, 7); ctx.stroke();
    rr(ctx, x - 44, y - 118, 88, 30, 15); ctx.fillStyle = '#123a5e'; ctx.fill();
    text(ctx, `🛡 ${block}`, x, y - 102, 18, '#bfe0ff');
  }
  if (glare > 0) text(ctx, `👁 Exposed ${glare}`, x, y + 178, 15, '#c86bff');
  text(ctx, 'THE DIVER', x, y + 196, 14, '#9fd8e8');
}

function drawCreature(ctx, e, x, y, t) {
  const s = e.scale, bob = Math.sin(t * 0.0018 + x) * 6;
  y += bob;
  ctx.save();
  if (e.flash > 0) { ctx.shadowColor = '#fff'; ctx.shadowBlur = 40 * e.flash; }
  ctx.fillStyle = e.color; ctx.strokeStyle = e.color;
  const eye = (ex, ey, r = 5) => {
    ctx.fillStyle = '#06111e'; ctx.beginPath(); ctx.arc(ex, ey, r, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex + 1.5, ey - 1.5, r * 0.4, 0, 7); ctx.fill();
    ctx.fillStyle = e.color;
  };
  switch (e.kind) {
    case 'jelly': {
      ctx.globalAlpha = 0.92;
      ctx.beginPath(); ctx.arc(x, y, 52 * s, Math.PI, 0); ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 0.55; ctx.lineWidth = 5; ctx.lineCap = 'round';
      for (let i = -3; i <= 3; i++) {
        ctx.beginPath(); ctx.moveTo(x + i * 14 * s, y + 4);
        ctx.quadraticCurveTo(x + i * 18 * s + Math.sin(t * 0.004 + i) * 10, y + 52 * s, x + i * 12 * s, y + 96 * s);
        ctx.stroke();
      }
      ctx.globalAlpha = 1; eye(x - 16 * s, y - 18 * s); eye(x + 16 * s, y - 18 * s);
      break;
    }
    case 'crab': {
      ctx.beginPath(); ctx.ellipse(x, y + 16 * s, 62 * s, 42 * s, 0, 0, 7); ctx.fill();
      for (const d of [-1, 1]) {
        ctx.beginPath(); ctx.arc(x + d * 78 * s, y - 22 * s, 30 * s, 0, 7); ctx.fill();
        ctx.fillStyle = '#06111e';
        ctx.beginPath(); ctx.moveTo(x + d * 78 * s, y - 22 * s);
        ctx.lineTo(x + d * 112 * s, y - 44 * s); ctx.lineTo(x + d * 104 * s, y - 8 * s); ctx.closePath(); ctx.fill();
        ctx.fillStyle = e.color; ctx.lineWidth = 7; ctx.lineCap = 'round';
        for (let i = 0; i < 3; i++) {
          ctx.beginPath(); ctx.moveTo(x + d * 44 * s, y + (30 + i * 10) * s);
          ctx.lineTo(x + d * 88 * s, y + (66 + i * 16) * s); ctx.stroke();
        }
        ctx.beginPath(); ctx.moveTo(x + d * 18 * s, y - 18 * s); ctx.lineTo(x + d * 24 * s, y - 46 * s); ctx.stroke();
        eye(x + d * 25 * s, y - 50 * s, 6);
      }
      break;
    }
    case 'eel': {
      ctx.lineWidth = 26 * s; ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = 0; i <= 20; i++) {
        const px = x - 95 * s + i * 9.5 * s, py = y + Math.sin(i * 0.55 + t * 0.004) * 30 * s;
        i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
      }
      ctx.stroke();
      ctx.beginPath(); ctx.ellipse(x - 100 * s, y + Math.sin(t * 0.004) * 30 * s, 26 * s, 18 * s, 0, 0, 7); ctx.fill();
      eye(x - 108 * s, y - 6 * s + Math.sin(t * 0.004) * 30 * s, 5);
      ctx.strokeStyle = '#fff7ae'; ctx.lineWidth = 2.5;
      for (let i = 0; i < 4; i++) {
        const px = x - 50 * s + i * 38 * s, py = y - 34 * s + Math.sin(t * 0.01 + i * 2) * 8;
        ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + 8, py + 14); ctx.lineTo(px - 2, py + 14);
        ctx.lineTo(px + 7, py + 28); ctx.stroke();
      }
      break;
    }
    case 'angler': {
      ctx.beginPath(); ctx.ellipse(x, y + 10 * s, 74 * s, 52 * s, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x + 66 * s, y + 10 * s);
      ctx.lineTo(x + 118 * s, y - 34 * s); ctx.lineTo(x + 118 * s, y + 54 * s); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = e.color; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(x - 30 * s, y - 34 * s);
      ctx.quadraticCurveTo(x - 66 * s, y - 92 * s, x - 96 * s, y - 70 * s); ctx.stroke();
      ctx.save(); ctx.shadowColor = '#ffe45c'; ctx.shadowBlur = 30;
      ctx.fillStyle = '#ffe45c'; ctx.beginPath(); ctx.arc(x - 100 * s, y - 66 * s, 11 * s, 0, 7); ctx.fill(); ctx.restore();
      ctx.fillStyle = '#06111e';
      ctx.beginPath(); ctx.ellipse(x - 52 * s, y + 26 * s, 30 * s, 17 * s, 0.2, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff';
      for (let i = 0; i < 6; i++) {
        const tx = x - (76 - i * 10) * s;
        ctx.beginPath(); ctx.moveTo(tx, y + 12 * s); ctx.lineTo(tx + 4 * s, y + 30 * s); ctx.lineTo(tx + 8 * s, y + 12 * s); ctx.fill();
      }
      eye(x - 34 * s, y - 14 * s, 6);
      break;
    }
    case 'octopus': {
      ctx.beginPath(); ctx.arc(x, y - 8 * s, 50 * s, Math.PI, 0);
      ctx.lineTo(x + 50 * s, y + 26 * s); ctx.lineTo(x - 50 * s, y + 26 * s); ctx.closePath(); ctx.fill();
      ctx.lineWidth = 13 * s; ctx.lineCap = 'round';
      for (let i = -3; i <= 3; i++) {
        ctx.beginPath(); ctx.moveTo(x + i * 14 * s, y + 22 * s);
        ctx.quadraticCurveTo(x + i * 24 * s + Math.sin(t * 0.003 + i * 1.7) * 14, y + 66 * s, x + i * 20 * s, y + 100 * s);
        ctx.stroke();
      }
      eye(x - 18 * s, y - 6 * s, 7); eye(x + 18 * s, y - 6 * s, 7);
      break;
    }
    case 'shark': {
      ctx.beginPath();
      ctx.moveTo(x - 115 * s, y);
      ctx.quadraticCurveTo(x - 30 * s, y - 52 * s, x + 70 * s, y - 26 * s);
      ctx.lineTo(x + 128 * s, y - 72 * s); ctx.lineTo(x + 104 * s, y);
      ctx.lineTo(x + 128 * s, y + 66 * s); ctx.lineTo(x + 66 * s, y + 30 * s);
      ctx.quadraticCurveTo(x - 40 * s, y + 48 * s, x - 115 * s, y); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x + 6 * s, y - 40 * s);
      ctx.lineTo(x + 34 * s, y - 86 * s); ctx.lineTo(x + 52 * s, y - 34 * s); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#eef6fb';
      ctx.beginPath(); ctx.moveTo(x - 112 * s, y + 4 * s);
      ctx.quadraticCurveTo(x - 30 * s, y + 44 * s, x + 60 * s, y + 28 * s);
      ctx.quadraticCurveTo(x - 30 * s, y + 20 * s, x - 112 * s, y + 4 * s); ctx.fill();
      ctx.fillStyle = '#fff';
      for (let i = 0; i < 7; i++) {
        const tx = x - (104 - i * 13) * s;
        ctx.beginPath(); ctx.moveTo(tx, y + 8 * s); ctx.lineTo(tx + 5 * s, y + 24 * s); ctx.lineTo(tx + 10 * s, y + 8 * s); ctx.fill();
      }
      eye(x - 76 * s, y - 14 * s, 5.5);
      break;
    }
    case 'whale': {
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.moveTo(x - 125 * s, y + 6 * s);
      ctx.quadraticCurveTo(x - 60 * s, y - 58 * s, x + 60 * s, y - 40 * s);
      ctx.lineTo(x + 140 * s, y - 84 * s); ctx.lineTo(x + 116 * s, y - 6 * s);
      ctx.lineTo(x + 142 * s, y + 62 * s); ctx.lineTo(x + 58 * s, y + 38 * s);
      ctx.quadraticCurveTo(x - 70 * s, y + 58 * s, x - 125 * s, y + 6 * s); ctx.fill();
      ctx.globalAlpha = 0.5; ctx.strokeStyle = '#dff4ff'; ctx.lineWidth = 3;
      for (let i = 0; i < 5; i++) {
        ctx.beginPath(); ctx.arc(x - 60 * s + i * 26 * s, y + 6 * s, 30 * s, 0.4, 2.4); ctx.stroke();
      }
      ctx.globalAlpha = 1; eye(x - 88 * s, y - 10 * s, 6);
      break;
    }
    case 'wreck': {
      ctx.fillStyle = '#3d5a4a';
      rr(ctx, x - 105 * s, y - 26 * s, 210 * s, 58 * s, 29 * s); ctx.fill();
      rr(ctx, x - 26 * s, y - 66 * s, 62 * s, 44 * s, 8 * s); ctx.fill();
      ctx.fillStyle = '#2c4438';
      ctx.beginPath(); ctx.moveTo(x + 100 * s, y); ctx.lineTo(x + 142 * s, y - 48 * s);
      ctx.lineTo(x + 142 * s, y + 48 * s); ctx.closePath(); ctx.fill();
      for (let i = 0; i < 5; i++) {
        ctx.save(); ctx.shadowColor = '#ffe45c'; ctx.shadowBlur = 16;
        ctx.fillStyle = '#ffe45c';
        ctx.beginPath(); ctx.arc(x - (72 - i * 36) * s, y + 2 * s, 8 * s, 0, 7); ctx.fill(); ctx.restore();
      }
      ctx.strokeStyle = 'rgba(127,224,122,.7)'; ctx.lineWidth = 4;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath(); ctx.moveTo(x - 80 * s + i * 52 * s, y + 28 * s);
        ctx.quadraticCurveTo(x - 70 * s + i * 52 * s, y + 66 * s, x - 86 * s + i * 52 * s, y + 92 * s); ctx.stroke();
      }
      text(ctx, '⚠', x + 4 * s, y - 44 * s, 26 * s, '#ffb830');
      break;
    }
    case 'boss': {
      // tentacles
      ctx.lineWidth = 20 * s; ctx.lineCap = 'round';
      for (let i = -3; i <= 3; i++) {
        ctx.beginPath(); ctx.moveTo(x + i * 30 * s, y + 40 * s);
        ctx.quadraticCurveTo(x + i * 52 * s + Math.sin(t * 0.0025 + i * 2) * 22, y + 110 * s,
          x + i * 44 * s, y + 158 * s);
        ctx.stroke();
      }
      // great eye
      const eg = ctx.createRadialGradient(x, y, 10, x, y, 105 * s);
      eg.addColorStop(0, '#fff'); eg.addColorStop(0.45, '#ffd9de');
      eg.addColorStop(0.75, '#8c2434'); eg.addColorStop(1, '#4a0f1c');
      ctx.fillStyle = eg;
      ctx.beginPath(); ctx.ellipse(x, y, 118 * s, 82 * s, 0, 0, 7); ctx.fill();
      const look = Math.sin(t * 0.0007) * 16;
      ctx.fillStyle = '#ff4d5e'; ctx.beginPath(); ctx.arc(x + look, y, 44 * s, 0, 7); ctx.fill();
      ctx.fillStyle = '#14040a'; ctx.beginPath(); ctx.ellipse(x + look, y, 15 * s, 34 * s, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + look - 12 * s, y - 16 * s, 8 * s, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(255,77,94,.65)'; ctx.lineWidth = 3;
      for (let i = 0; i < 7; i++) {
        const a = i / 7 * Math.PI * 2;
        ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * 52 * s, y + Math.sin(a) * 38 * s);
        ctx.lineTo(x + Math.cos(a) * 104 * s, y + Math.sin(a) * 72 * s); ctx.stroke();
      }
      break;
    }
    default: ctx.beginPath(); ctx.arc(x, y, 50 * s, 0, 7); ctx.fill();
  }
  ctx.restore();
  if (e.flash > 0) e.flash = Math.max(0, e.flash - 0.04);
  return y;
}

export function enemyPositions(g) {
  const alive = g.combat.enemies;
  const n = alive.length;
  const xs = n === 1 ? [880] : n === 2 ? [670, 1015] : n === 3 ? [555, 820, 1085]
    : alive.map((_, i) => 520 + i * (580 / (n - 1)));
  return alive.map((e, i) => ({
    e, x: xs[i], y: e.boss ? 288 : 306 + (i % 2) * 22,
  }));
}

function drawIntentBadge(ctx, e, x, y, t) {
  const it = intentLabel(e.intent);
  const label = `${it.icon} ${it.text}`;
  ctx.font = '800 24px "Segoe UI", system-ui, sans-serif';
  const w = Math.max(86, ctx.measureText(label).width + 34);
  const pulse = 1 + Math.sin(t * 0.005) * 0.03;
  ctx.save(); ctx.translate(x, y); ctx.scale(pulse, pulse);
  ctx.shadowColor = it.color; ctx.shadowBlur = 18;
  rr(ctx, -w / 2, -24, w, 48, 24); ctx.fillStyle = it.color; ctx.fill();
  ctx.shadowBlur = 0;
  rr(ctx, -w / 2, -24, w, 48, 24); ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 2.5; ctx.stroke();
  text(ctx, label, 0, 1, 24, '#fff');
  ctx.restore();
}

function drawEnemyHud(ctx, e, x, y) {
  text(ctx, e.name.toUpperCase(), x, y, 16, e.elite || e.boss ? '#ffb830' : '#cfe8f5');
  const w = 190;
  rr(ctx, x - w / 2, y + 12, w, 20, 10); ctx.fillStyle = '#2a0f16'; ctx.fill();
  rr(ctx, x - w / 2, y + 12, w * Math.max(0, e.hp / e.maxHp), 20, 10);
  ctx.fillStyle = '#ff4d5e'; ctx.fill();
  text(ctx, `${Math.max(0, e.hp)}/${e.maxHp}`, x, y + 23, 14, '#fff');
  const tags = [];
  if (e.block > 0) tags.push([`🛡 ${e.block}`, '#4da3ff']);
  if (e.glare > 0) tags.push([`☀ Glare ${e.glare}`, '#ffb830']);
  if (e.undertow > 0) tags.push([`≋ Undertow ${e.undertow}`, '#1ce8c8']);
  if (e.strength > 0) tags.push([`⬆ Str ${e.strength}`, '#ff9a5c']);
  if (e.weak > 0) tags.push([`⬇ Weak ${e.weak}`, '#9a7bff']);
  tags.forEach(([s, col], i) => {
    const tx = x + (i - (tags.length - 1) / 2) * 118;
    rr(ctx, tx - 56, y + 38, 112, 26, 13); ctx.fillStyle = 'rgba(4,16,28,.85)'; ctx.fill();
    ctx.strokeStyle = col; ctx.lineWidth = 1.6; ctx.stroke();
    text(ctx, s, tx, y + 52, 14, col);
  });
}

export function drawCard(ctx, g, inst, x, y, w, h, opts = {}) {
  const card = CARD_BY_ID[inst.id];
  const school = SCHOOLS[card.school];
  const playable = opts.playable !== false;
  ctx.save();
  if (opts.lift) { ctx.shadowColor = school.color; ctx.shadowBlur = 26; }
  rr(ctx, x, y, w, h, 14);
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, school.dark); grad.addColorStop(1, '#081826');
  ctx.fillStyle = grad; ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = opts.selected ? '#fff' : school.color;
  ctx.lineWidth = opts.selected ? 4 : 2.6; ctx.stroke();
  // art window
  rr(ctx, x + 10, y + 40, w - 20, h * 0.34, 10);
  const ag = ctx.createRadialGradient(x + w / 2, y + 40 + h * 0.17, 6, x + w / 2, y + 40 + h * 0.17, w * 0.62);
  ag.addColorStop(0, school.color + '55'); ag.addColorStop(1, 'rgba(4,14,24,.9)');
  ctx.fillStyle = ag; ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 1.4; ctx.stroke();
  text(ctx, card.icon, x + w / 2, y + 42 + h * 0.17, h * 0.21, '#fff');
  // cost orb
  ctx.save(); ctx.shadowColor = '#ffb830'; ctx.shadowBlur = 12;
  ctx.fillStyle = playable ? '#ffb830' : '#6b5a33';
  ctx.beginPath(); ctx.arc(x + 22, y + 22, 19, 0, 7); ctx.fill(); ctx.restore();
  ctx.strokeStyle = '#fff3cf'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x + 22, y + 22, 19, 0, 7); ctx.stroke();
  const cost = g && g.combat ? cardCost(g, inst) : card.cost;
  text(ctx, String(cost), x + 22, y + 23, 22, '#3a2403');
  // name + school
  text(ctx, card.name + (inst.up ? '+' : ''), x + w / 2 + 14, y + 22, Math.min(16, (w - 54) / Math.max(6, card.name.length) * 1.85),
    inst.up ? '#ffe45c' : '#fff');
  text(ctx, `${school.name} · ${card.rarity}${card.power ? ' · POWER' : ''}`,
    x + w / 2, y + 48 + h * 0.34, 11.5, school.color);
  wrap(ctx, cardText(inst), x + w / 2, y + 68 + h * 0.34, w - 22, 14.5, '#e8f4fb', 18);
  const pips = { starter:0, common:1, uncommon:2, rare:3, curse:0 }[card.rarity] || 0;
  for (let i = 0; i < pips; i++) {
    ctx.fillStyle = '#ffe45c';
    ctx.beginPath(); ctx.arc(x + w - 16 - i * 15, y + h - 15, 4.5, 0, 7); ctx.fill();
  }
  if (!playable) { rr(ctx, x, y, w, h, 14); ctx.fillStyle = 'rgba(2,6,12,.45)'; ctx.fill(); }
  ctx.restore();
}

function button(ctx, x, y, w, h, label, color, action, extra = {}) {
  ctx.save(); ctx.shadowColor = color; ctx.shadowBlur = 14;
  rr(ctx, x, y, w, h, h / 2); ctx.fillStyle = color; ctx.fill(); ctx.restore();
  rr(ctx, x, y, w, h, h / 2); ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, 20, '#08131f');
  hits.push({ x, y, w, h, action, ...extra });
}

function drawCombat(ctx, g, t, mouse) {
  const c = g.combat;
  drawDiver(ctx, 225, 330, t, c.block, c.playerGlare || 0);
  if (c.powers.length) {
    text(ctx, 'POWERS: ' + c.powers.map((p) => ({ resonance:'🔔 Resonance', eternal:'🕯 Eternal Lantern', spare:'🧯 Spare Tank' }[p])).join(' · '),
      225, 150, 15, '#ffe45c');
  }
  for (const { e, x, y } of enemyPositions(g)) {
    if (e.hp <= 0) continue;
    drawCreature(ctx, e, x, y, t);
    drawIntentBadge(ctx, e, x, Math.max(96, y - 118 * e.scale - 30), t);
    drawEnemyHud(ctx, e, x, y + 94 * e.scale + 20);
    hits.push({ x: x - 105, y: y - 110, w: 210, h: 230, action: 'enemy', enemy: e });
  }
  text(ctx, `TURN ${c.turn}`, 640, 104, 17, '#9fd8e8');
  // energy pressure gauge
  const gx = 92, gy = 672;
  ctx.save(); ctx.shadowColor = '#ffb830'; ctx.shadowBlur = 24;
  ctx.fillStyle = '#3a2a08'; ctx.beginPath(); ctx.arc(gx, gy, 56, 0, 7); ctx.fill(); ctx.restore();
  ctx.strokeStyle = '#c98f2e'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(gx, gy, 56, 0, 7); ctx.stroke();
  ctx.strokeStyle = '#ffb830'; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.arc(gx, gy, 46, Math.PI * 0.75,
    Math.PI * 0.75 + Math.PI * 1.5 * Math.min(1, c.energy / 4)); ctx.stroke();
  text(ctx, `${c.energy}/3`, gx, gy - 6, 30, '#ffb830');
  text(ctx, 'ENERGY', gx, gy + 24, 12, '#ffe0a0');
  if (c.energy > 3) text(ctx, '✦ BONUS', gx, gy + 72, 14, '#ffe45c');
  // piles
  const pile = (x, label, n, color) => {
    rr(ctx, x, 496, 74, 96, 10); ctx.fillStyle = '#0d2438'; ctx.fill();
    ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, '🂠', x + 37, 528, 30, color);
    text(ctx, String(n), x + 37, 560, 19, '#fff');
    text(ctx, label, x + 37, 606, 12, color);
  };
  pile(28, 'DRAW', c.draw.length, '#1ce8c8');
  pile(1096, 'DISCARD', c.discard.length, '#9fd8e8');
  pile(1184, 'EXHAUST', c.exhaust.length, '#c86bff');
  // hand fan
  const n = c.hand.length, cw = 152, ch = 222;
  const spread = Math.min(162, n > 1 ? 840 / (n - 1) : 0);
  const startX = 640 - ((n - 1) * spread) / 2 - cw / 2;
  c.hand.forEach((inst, i) => {
    const card = CARD_BY_ID[inst.id];
    const x = startX + i * spread;
    const hover = mouse.x >= x && mouse.x <= x + cw && mouse.y >= 566 && mouse.y <= 566 + ch;
    const lift = hover || c.selected === i ? -34 : Math.abs(i - (n - 1) / 2) * 5;
    drawCard(ctx, g, inst, x, 566 + lift, cw, ch, {
      playable: cardCost(g, inst) <= c.energy, lift: hover, selected: c.selected === i,
    });
    hits.push({ x, y: 566 + lift, w: cw, h: ch, action: 'card', index: i });
    text(ctx, String(i + 1), x + cw - 14, 566 + lift + 16, 13, 'rgba(255,255,255,.55)');
  });
  if (c.selected >= 0) text(ctx, 'Choose a target enemy…', 640, 540, 19, '#ffe45c');
  button(ctx, 1078, 656, 176, 62, 'END TURN ⏭', '#ffb830', 'endTurn');
}

function nodeXY(node, rows) {
  const rowW = rows[node.row].length;
  const x = rowW === 1 ? 640 : 640 + (node.col - (rowW - 1) / 2) * 270;
  return { x, y: 122 + node.row * 87 };
}

function drawMap(ctx, g, t, mouse) {
  text(ctx, 'THE DESCENT — choose your next room', 640, 88, 26, '#ffb830');
  for (let r = 0; r < g.rows.length; r++) {
    const yy = 122 + r * 87;
    text(ctx, `${(r + 1) * 900}m`, 92, yy, 15, 'rgba(159,216,232,.75)');
    ctx.strokeStyle = 'rgba(159,216,232,.18)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(140, yy); ctx.lineTo(1140, yy); ctx.stroke();
  }
  const avail = availableNodes(g);
  // links
  for (let r = 0; r < g.rows.length - 1; r++) {
    for (const a of g.rows[r]) for (const b of g.rows[r + 1]) {
      const pa = nodeXY(a, g.rows), pb = nodeXY(b, g.rows);
      const onPath = g.path.includes(a.id) && g.path.includes(b.id);
      ctx.strokeStyle = onPath ? '#1ce8c8' : 'rgba(140,205,235,.5)';
      ctx.lineWidth = onPath ? 4 : 2;
      ctx.setLineDash(onPath ? [] : [6, 7]);
      ctx.beginPath(); ctx.moveTo(pa.x, pa.y); ctx.lineTo(pb.x, pb.y); ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  for (const row of g.rows) for (const node of row) {
    const { x, y } = nodeXY(node, g.rows);
    const meta = NODE_TYPES[node.type];
    const isAvail = avail.includes(node);
    const isHere = g.node === node;
    if (isAvail) {
      ctx.save(); ctx.shadowColor = '#ffb830'; ctx.shadowBlur = 22 + Math.sin(t * 0.006) * 8;
      ctx.strokeStyle = '#ffb830'; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(x, y, 36, 0, 7); ctx.stroke(); ctx.restore();
    }
    ctx.fillStyle = node.visited ? '#123a2e' : '#0d2438';
    ctx.beginPath(); ctx.arc(x, y, 30, 0, 7); ctx.fill();
    ctx.strokeStyle = meta.color; ctx.lineWidth = 2.6; ctx.stroke();
    text(ctx, meta.icon, x, y + 1, 27, '#fff');
    text(ctx, meta.label, x, y + 44, 12.5, isAvail ? '#ffe45c' : '#9fd8e8');
    if (isHere) text(ctx, '🏮 YOU', x + 62, y, 15, '#ffb830');
    if (isAvail) hits.push({ x: x - 42, y: y - 42, w: 84, h: 84, action: 'node', node });
  }
  // legend
  const items = Object.values(NODE_TYPES);
  items.forEach((m, i) => text(ctx, `${m.icon} ${m.label}`, 128 + i * 196, 776, 14, m.color));
  text(ctx, `Deck ${g.deck.length} cards · Relics ${g.relics.length} · Kills ${g.stats.kills}`, 640, 742, 15, '#9fd8e8');
}

function drawReward(ctx, g, t, mouse) {
  drawDiver(ctx, 150, 320, t, 0, 0);
  ctx.fillStyle = 'rgba(3,10,18,.72)'; ctx.fillRect(230, 110, 980, 560);
  rr(ctx, 230, 110, 980, 560, 22); ctx.strokeStyle = '#1ce8c8'; ctx.lineWidth = 2.5; ctx.stroke();
  text(ctx, '🏆 VICTORY — ADD A CARD TO YOUR DECK', 720, 162, 27, '#ffe45c');
  text(ctx, g.message || '', 720, 198, 16, '#9fd8e8');
  g.reward.choices.forEach((id, i) => {
    const x = 330 + i * 270, y = 238;
    const hover = mouse.x >= x && mouse.x <= x + 220 && mouse.y >= y && mouse.y <= y + 310;
    drawCard(ctx, g, { id, up:false }, x, y + (hover ? -12 : 0), 220, 310, { lift: hover });
    hits.push({ x, y, w: 220, h: 310, action: 'reward', index: i });
  });
  button(ctx, 590, 584, 260, 56, 'SKIP · HEAL 4 HP', '#7fe07a', 'reward', { index: -1 });
}

function drawRest(ctx, g, t, mouse) {
  drawDiver(ctx, 300, 330, t, 0, 0);
  // oxygen vent glow
  const vg = ctx.createRadialGradient(300, 560, 10, 300, 560, 240);
  vg.addColorStop(0, 'rgba(127,224,122,.4)'); vg.addColorStop(1, 'transparent');
  ctx.fillStyle = vg; ctx.fillRect(40, 320, 520, 420);
  text(ctx, '🔥 OXYGEN REST', 820, 150, 32, '#ffb830');
  if (g.restMode === 'upgrade') {
    text(ctx, 'Choose a card to upgrade (+):', 820, 196, 19, '#cfe8f5');
    const cands = g.deck.map((d, i) => ({ d, i })).filter(({ d }) => !d.up).slice(0, 8);
    cands.forEach(({ d, i }, k) => {
      const x = 520 + (k % 4) * 168, y = 240 + Math.floor(k / 4) * 240;
      drawCard(ctx, g, { id: d.id, up: true }, x, y, 152, 214, {});
      hits.push({ x, y, w: 152, h: 214, action: 'upgrade', index: i });
    });
    if (!cands.length) button(ctx, 700, 420, 240, 56, 'CONTINUE', '#1ce8c8', 'continue');
  } else {
    const heal = Math.floor(g.maxHp * 0.3);
    button(ctx, 600, 280, 440, 84, `🫧 REST — HEAL ${heal} HP`, '#7fe07a', 'rest', { what: 'heal' });
    button(ctx, 600, 400, 440, 84, '🏮 TEND LANTERN — UPGRADE A CARD', '#ffb830', 'rest', { what: 'upgrade' });
    if (g.relics.includes('compass'))
      text(ctx, '🧭 Wreck Compass: resting also lets you upgrade.', 820, 540, 16, '#ffe45c');
  }
}

function drawEvent(ctx, g, t) {
  const ev = g.event;
  drawDiver(ctx, 240, 330, t, 0, 0);
  ctx.fillStyle = 'rgba(3,10,18,.78)'; rr(ctx, 420, 150, 700, 470, 22); ctx.fill();
  rr(ctx, 420, 150, 700, 470, 22); ctx.strokeStyle = '#c86bff'; ctx.lineWidth = 2.5; ctx.stroke();
  text(ctx, ev.icon, 770, 226, 58, '#fff');
  text(ctx, ev.title.toUpperCase(), 770, 292, 28, '#c86bff');
  wrap(ctx, ev.body, 770, 342, 600, 18, '#e8f4fb', 25);
  ev.choices.forEach((ch, i) => {
    button(ctx, 500, 430 + i * 92, 540, 68, ch.label, i ? '#1ce8c8' : '#ffb830', 'event', { index: i });
  });
}

function drawTitle(ctx, g, t) {
  drawDiver(ctx, 640, 330, t, 0, 0);
  // boss eye looming right, jelly left
  drawCreature(ctx, { kind:'boss', color:'#ff4d5e', scale:0.85, flash:0 }, 1010, 300, t);
  drawCreature(ctx, { kind:'jelly', color:'#ff8fd8', scale:1.0, flash:0 }, 250, 290, t);
  drawCreature(ctx, { kind:'angler', color:'#6be8ff', scale:0.9, flash:0 }, 300, 500, t);
  text(ctx, 'TRENCHLIGHT', 640, 128, 84, '#ffb830');
  text(ctx, 'A ROGUELIKE DECKBUILDER · 7 ROOMS DOWN TO THE TRENCH GOD', 640, 182, 19, '#1ce8c8');
  wrap(ctx, 'Build a deck of Tide, Lantern and Oxygen cards. Read every enemy intent, ' +
    'stack Undertow and Glare, gather relics — and keep your lantern lit.',
    640, 224, 760, 17, '#cfe8f5', 23);
  button(ctx, 490, 580, 300, 72, '🏮 BEGIN THE DESCENT', '#ffb830', 'start');
  text(ctx, 'Mouse: click cards & targets · Keys 1–9 play cards · Space ends turn · M map', 640, 700, 15, '#9fd8e8');
  text(ctx, '28 cards · 11 creatures · 8 relics · branching map · boss with 3 phases', 640, 730, 15, '#7fb8cc');
}

function drawOver(ctx, g, t) {
  const won = g.over === 'won';
  drawDiver(ctx, 300, 330, t, 0, 0);
  if (won) drawCreature(ctx, { kind:'jelly', color:'#ffe45c', scale:1.1, flash:0 }, 1010, 300, t);
  else drawCreature(ctx, { kind:'boss', color:'#ff4d5e', scale:0.9, flash:0 }, 1010, 300, t);
  ctx.fillStyle = 'rgba(3,10,18,.82)'; rr(ctx, 470, 120, 620, 540, 22); ctx.fill();
  rr(ctx, 470, 120, 620, 540, 22); ctx.strokeStyle = won ? '#ffe45c' : '#ff4d5e'; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, won ? '🌅 THE LANTERN RISES' : '🌑 THE LIGHT GOES OUT', 780, 176, 34, won ? '#ffe45c' : '#ff4d5e');
  text(ctx, won ? 'The Trench God closes its eye. You surface with the dawn.'
    : 'The trench keeps another lantern. The deck drifts down.', 780, 216, 16, '#cfe8f5');
  text(ctx, '— DEEP-SEA LOG —', 780, 262, 17, '#1ce8c8');
  const rows = [
    ['Depth reached', `${Math.max(0, g.row + 1)}/7 rooms · ${(g.row + 1) * 900}m`],
    ['Creatures sunk', String(g.stats.kills)],
    ['Cards played', String(g.stats.cardsPlayed)],
    ['Biggest hit', String(g.stats.biggestHit)],
    ['Turns', String(g.stats.turns)],
    ['Final HP', `${g.hp}/${g.maxHp}`],
    ['Deck size', `${g.deck.length} cards`],
    ['Relics', g.relics.map((id) => RELIC_BY_ID[id].icon).join(' ')],
  ];
  rows.forEach(([k, v], i) => {
    text(ctx, k, 560, 302 + i * 36, 17, '#9fd8e8', 'left');
    text(ctx, v, 1000, 302 + i * 36, 17, '#fff', 'right');
  });
  button(ctx, 630, 596, 300, 60, '🏮 DIVE AGAIN', '#ffb830', 'restart');
}

export function draw(ctx, g, t, mouse) {
  hits = [];
  const sx = g.shake > 0 ? (Math.random() - 0.5) * 14 * g.shake : 0;
  const sy = g.shake > 0 ? (Math.random() - 0.5) * 10 * g.shake : 0;
  if (g.shake > 0) g.shake = Math.max(0, g.shake - 0.05);
  ctx.save(); ctx.translate(sx, sy);
  drawBackground(ctx, t, Math.max(0, g.row) / 7);
  if (g.screen === 'title') drawTitle(ctx, g, t);
  else if (g.screen === 'combat' || g.screen === 'reward') {
    if (g.screen === 'combat') drawCombat(ctx, g, t, mouse);
    else drawReward(ctx, g, t, mouse);
  }
  else if (g.screen === 'map') drawMap(ctx, g, t, mouse);
  else if (g.screen === 'rest') drawRest(ctx, g, t, mouse);
  else if (g.screen === 'event') drawEvent(ctx, g, t);
  else if (g.screen === 'over') drawOver(ctx, g, t);
  // floating combat text
  const pos = g.combat ? enemyPositions(g) : [];
  g.fx = g.fx.filter((f) => f.t < 1);
  for (const f of g.fx) {
    f.t += 0.016;
    let x = 225, y = 210;
    if (f.who !== 'player') {
      const p = pos.find((q) => q.e === f.who);
      if (p) { x = p.x; y = p.y - 90; }
    }
    ctx.globalAlpha = 1 - f.t;
    text(ctx, f.text, x, y - f.t * 56, 23, f.color);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  if (g.screen !== 'title') drawTopBar(ctx, g);
}
