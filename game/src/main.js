// Boot, input routing, deterministic ?shot= scenes for screenshots.
import { newRun, enterNode, playCard, endTurn, takeReward, restChoice, upgradeCard, eventChoice } from './state.js';
import { CARD_BY_ID } from './cards.js';
import { RELIC_BY_ID } from './relics.js';
import { draw, hits } from './render.js';
import { seedFromUrl } from './rng.js';
import { sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = seedFromUrl();
let g = newRun(seed);
const mouse = { x: -99, y: -99 };

function fit() {
  const s = Math.min(innerWidth / 1280, innerHeight / 800);
  canvas.style.width = `${1280 * s}px`;
  canvas.style.height = `${800 * s}px`;
}
addEventListener('resize', fit); fit();

function toGame(ev) {
  const r = canvas.getBoundingClientRect();
  return { x: (ev.clientX - r.left) * 1280 / r.width, y: (ev.clientY - r.top) * 800 / r.height };
}
canvas.addEventListener('mousemove', (ev) => Object.assign(mouse, toGame(ev)));

function tryPlayCard(i) {
  const c = g.combat; if (!c) return;
  const inst = c.hand[i]; if (!inst) return;
  const card = CARD_BY_ID[inst.id];
  const alive = c.enemies.filter((e) => e.hp > 0);
  if (card.target && alive.length > 1) {
    c.selected = c.selected === i ? -1 : i;
    sfx.click();
    return;
  }
  if (playCard(g, i, c.enemies.indexOf(alive[0]))) { sfx.card(); setTimeout(() => sfx.hit(), 60); }
}

canvas.addEventListener('click', (ev) => {
  const p = toGame(ev);
  const hit = [...hits].reverse().find((h) => p.x >= h.x && p.x <= h.x + h.w && p.y >= h.y && p.y <= h.y + h.h);
  if (!hit) return;
  switch (hit.action) {
    case 'start': g.screen = 'map'; sfx.bubble(); break;
    case 'restart': g = newRun((Date.now() % 1000000000)); g.screen = 'map'; break;
    case 'mute': g.muted = !g.muted; break;
    case 'relic': g.message = `${RELIC_BY_ID[hit.id].name}: ${RELIC_BY_ID[hit.id].text}`; break;
    case 'node': g.message = ''; enterNode(g, hit.node); sfx.bubble(); break;
    case 'card': tryPlayCard(hit.index); break;
    case 'enemy': {
      const c = g.combat;
      if (c && c.selected >= 0) {
        if (playCard(g, c.selected, c.enemies.indexOf(hit.enemy))) { sfx.card(); setTimeout(() => sfx.hit(), 60); }
      }
      break;
    }
    case 'endTurn': {
      const before = g.hp;
      endTurn(g);
      if (g.hp < before) sfx.hit(); else sfx.bubble();
      if (g.screen === 'over') (g.over === 'won' ? sfx.win : sfx.lose)();
      break;
    }
    case 'reward': takeReward(g, hit.index); sfx.heal(); break;
    case 'rest': restChoice(g, hit.what); sfx.heal(); break;
    case 'upgrade': upgradeCard(g, hit.index); sfx.win(); break;
    case 'continue': g.screen = 'map'; break;
    case 'event': eventChoice(g, hit.index); sfx.bubble(); break;
  }
  if (g.screen === 'reward') sfx.win();
});

addEventListener('keydown', (ev) => {
  if (g.screen === 'title' && (ev.key === ' ' || ev.key === 'Enter')) { g.screen = 'map'; return; }
  if (g.screen !== 'combat') return;
  if (ev.key >= '1' && ev.key <= '9') tryPlayCard(+ev.key - 1);
  else if (ev.key === ' ') { ev.preventDefault(); endTurn(g); }
  else if (ev.key === 'Escape' && g.combat) g.combat.selected = -1;
});

// ---- deterministic screenshot scenes (?shot=combat|map|reward|boss&seed=N) ----
function setupShot(name) {
  g = newRun(seed);
  if (name === 'combat' || name === 'boss') {
    // walk a plausible path first so deck/relics/HP look mid-run
    g.row = name === 'boss' ? 5 : 2;
    g.node = g.rows[g.row][0]; g.node.visited = true;
    g.path = g.rows.slice(0, g.row + 1).map((r) => r[0].id);
    g.rows.slice(0, g.row + 1).forEach((r) => { r[0].visited = true; });
    g.hp = name === 'boss' ? 46 : 58;
    g.deck.push({ id:'vortex', up:true }, { id:'spotlight', up:false }, { id:'tsunami', up:false },
      { id:'vent', up:false }, { id:'eternal', up:false });
    g.relics.push('umbrella', 'mirror');
    if (name === 'combat') g.rows[g.row + 1][1].type = 'battle';
    enterNode(g, g.rows[g.row + 1][name === 'boss' ? 0 : 1]);
    const c = g.combat;
    if (name === 'combat') {
      // stage a rich hand + statuses for the cover shot
      c.hand = [{ id:'tsunami', up:false }, { id:'vortex', up:true }, { id:'spotlight', up:false },
        { id:'hull', up:false }, { id:'vent', up:false }];
      c.energy = 3; c.block = 8; c.turn = 3;
      c.enemies[0].glare = 2; c.enemies[0].undertow = 4;
      c.enemies[0].hp = Math.floor(c.enemies[0].maxHp * 0.62);
      if (c.enemies.length === 1) c.enemies.push({
        id:'jelly', name:'Glow Jelly', kind:'jelly', color:'#ff8fd8', scale:0.95,
        hp:19, maxHp:24, block:0, glare:1, undertow:2, strength:0, weak:0,
        thorns:0, turn:1, phase3:0, intent:{ do:'curse' }, flash:0,
      });
    } else {
      c.hand = [{ id:'searing', up:true }, { id:'detonate', up:false }, { id:'bulwark', up:false },
        { id:'anchor', up:false }, { id:'limit', up:false }];
      c.energy = 4; c.block = 13; c.turn = 6;
      c.enemies[0].glare = 3; c.enemies[0].undertow = 7;
      c.enemies[0].hp = Math.floor(c.enemies[0].maxHp * 0.58);
    }
  } else if (name === 'map') {
    g.row = 2; g.node = g.rows[2][1];
    g.path = [g.rows[0][0].id, g.rows[1][1].id, g.rows[2][1].id];
    [g.rows[0][0], g.rows[1][1], g.rows[2][1]].forEach((n) => { n.visited = true; });
    g.hp = 54; g.relics.push('umbrella');
    g.deck.push({ id:'vortex', up:true }, { id:'beacon', up:false }, { id:'spare', up:false });
    g.stats.kills = 7;
    g.screen = 'map';
  } else if (name === 'reward') {
    g.row = 1; g.node = g.rows[1][0]; g.node.visited = true;
    g.path = [g.rows[0][0].id, g.rows[1][0].id];
    g.hp = 61; g.relics.push('battery');
    g.message = 'Elite dropped the Eel Battery! Choose a card for your deck.';
    g.reward = { choices: ['tsunami', 'eternal', 'overdrive'], source: 'elite' };
    g.screen = 'reward';
  }
  window.__shotInfo = { shot: name, screen: g.screen, hp: g.hp, deck: g.deck.length };
  window.__shotReady = true;
}
const shot = params.get('shot');
if (shot) setupShot(shot);

window.__game = () => g;
function frame(t) {
  draw(ctx, g, t, mouse);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
