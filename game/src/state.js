// Run state + combat engine. Pure logic, no DOM: the same code drives the
// browser game and the headless simulation tests.
import { makeRng } from './rng.js';
import { CARD_BY_ID, STARTER_DECK, REWARD_POOL, upgradedOps } from './cards.js';
import { ENEMIES, ENCOUNTERS, ELITES, bossIntent } from './enemies.js';
import { RELICS, EVENTS } from './relics.js';

export const NODE_TYPES = {
  battle: { icon:'⚔', label:'Battle', color:'#ff8a5c' },
  elite:  { icon:'💀', label:'Elite', color:'#ff4d5e' },
  rest:   { icon:'🔥', label:'Oxygen Rest', color:'#ffb830' },
  chest:  { icon:'📦', label:'Wreck Chest', color:'#ffe45c' },
  event:  { icon:'❓', label:'Deep Event', color:'#c86bff' },
  boss:   { icon:'👁', label:'Trench God', color:'#ff4d5e' },
};

// Branching descent map: 7 rows, pick a node each row, boss at the bottom.
const MAP_ROWS = [
  ['battle','battle'],
  ['battle','event','rest'],
  ['elite','battle','chest'],
  ['battle','rest','event'],
  ['elite','battle'],
  ['rest','chest'],
  ['boss'],
];

export function newRun(seed) {
  const rng = makeRng(seed);
  const rows = MAP_ROWS.map((types, r) =>
    types.map((type, c) => ({ type, row:r, col:c, id:`${r}-${c}`, visited:false })));
  // shuffle columns within middle rows for variety, keep boss last
  for (let r = 1; r < rows.length - 1; r++) rng.shuffle(rows[r]);
  rows.forEach((row, r) => row.forEach((n, c) => { n.col = c; n.id = `${r}-${c}`; }));
  return {
    seed, rng, screen:'title', hp:82, maxHp:82,
    deck: STARTER_DECK.map((id) => ({ id, up:false })),
    relics:['bell'], rows, row:-1, node:null, path:[],
    combat:null, reward:null, event:null, restMode:null, message:'',
    stats:{ kills:0, cardsPlayed:0, biggestHit:0, rooms:0, turns:0 },
    fx:[], shake:0, muted:false, over:null,
  };
}

export function availableNodes(g) {
  const next = g.rows[g.row + 1];
  if (!next) return [];
  if (!g.node) return next;
  // reachable: same or neighbouring column (scaled between row widths)
  const cur = g.node, curW = g.rows[g.row].length, nextW = next.length;
  const center = nextW === 1 ? 0 : (cur.col / Math.max(1, curW - 1)) * (nextW - 1);
  return next.filter((n) => Math.abs(n.col - center) <= 1.01);
}

function fx(g, who, text, color) { g.fx.push({ who, text, color, t:0 }); }

function makeEnemy(g, id) {
  const d = ENEMIES[id];
  const hp = d.hp + g.rng.int(-3, 4);
  return { id, name:d.name, kind:d.kind, color:d.color, scale:d.scale, elite:!!d.elite, boss:!!d.boss,
    hp, maxHp:hp, block:d.startBlock || 0, glare:0, undertow:0, strength:0, weak:0,
    thorns:d.thorns || 0, turn:0, phase3:0, intent:null, flash:0 };
}
function rollIntent(g, e) {
  if (e.boss) { e.intent = bossIntent(e); return; }
  const d = ENEMIES[e.id];
  if (d.enrage && e.hp <= e.maxHp / 2) e.intent = { do:'attack', n:18 };
  else e.intent = d.pattern[e.turn % d.pattern.length];
}

export function enterNode(g, node) {
  g.node = node; g.row = node.row; node.visited = true;
  g.path.push(node.id); g.stats.rooms++;
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    startCombat(g, node.type);
  } else if (node.type === 'rest') { g.screen = 'rest'; g.restMode = null; }
  else if (node.type === 'chest') {
    const relic = gainRelic(g);
    g.message = relic ? `The chest held the ${relic.name}!` : 'The chest held only silt.';
    if (g.relics.includes('blackbox')) offerReward(g, 'chest');
    else g.screen = 'map';
  } else if (node.type === 'event') {
    g.event = g.rng.pick(EVENTS); g.screen = 'event';
  }
}

export function startCombat(g, kind) {
  const depth = Math.min(ENCOUNTERS.length - 1, Math.floor(g.row / 1.4));
  let ids;
  if (kind === 'boss') ids = ['leviathan'];
  else if (kind === 'elite') ids = [g.rng.pick(ELITES)];
  else ids = g.rng.pick(ENCOUNTERS[depth]);
  const c = {
    kind, enemies: ids.map((id) => makeEnemy(g, id)),
    draw: g.rng.shuffle(g.deck.map((d) => ({ ...d }))),
    hand:[], discard:[], exhaust:[], energy:3, block:0, turn:0,
    powers:[], flags:{}, selected:-1, cardsThisTurn:0, valveUsed:false, log:[],
  };
  g.combat = c; g.screen = 'combat';
  if (g.relics.includes('pearl')) c.block += 4 * Math.floor(g.deck.length / 5);
  c.enemies.forEach((e) => rollIntent(g, e));
  startPlayerTurn(g);
}

function drawCards(g, n) {
  const c = g.combat;
  for (let i = 0; i < n; i++) {
    if (c.hand.length >= 10) return;
    if (!c.draw.length) {
      if (!c.discard.length) return;
      c.draw = g.rng.shuffle(c.discard); c.discard = [];
    }
    c.hand.push(c.draw.pop());
  }
}

function startPlayerTurn(g) {
  const c = g.combat;
  c.turn++; g.stats.turns++;
  c.block = c.flags.retain ? Math.min(c.block, c.flags.retain) : 0;
  c.flags = {};
  c.energy = 3 + (c.turn === 1 && g.relics.includes('bell') ? 1 : 0);
  c.cardsThisTurn = 0;
  if (c.powers.includes('eternal')) {
    const alive = c.enemies.filter((e) => e.hp > 0);
    if (alive.length) { const t = g.rng.pick(alive); t.glare += 1; fx(g, t, 'Glare +1', '#ffb830'); }
    c.block += 3;
  }
  if (c.flagsBackflow) {
    const alive = c.enemies.filter((e) => e.hp > 0);
    if (alive.length) applyUndertow(g, g.rng.pick(alive), 3);
    c.flagsBackflow = false;
  }
  drawCards(g, 5 + (c.powers.includes('spare') ? 1 : 0) - (c.inkNext ? 1 : 0));
  c.inkNext = false;
  if (c.playerGlare > 0) c.playerGlare--;
  c.enemies.forEach((e) => { e.weak = 0; });
}

function applyUndertow(g, e, n) {
  const c = g.combat;
  let total = n + (c.powers.includes('resonance') ? 1 : 0);
  e.undertow += total;
  fx(g, e, `Undertow +${total}`, '#1ce8c8');
  if (g.relics.includes('umbrella')) { c.block += 2; fx(g, 'player', '+2 Block', '#4da3ff'); }
}

function dealDamage(g, e, raw, opts = {}) {
  const c = g.combat;
  let n = raw;
  if (e.glare > 0) {
    const bonus = opts.searing ? 1.0 : (g.relics.includes('mirror') ? 0.75 : 0.5);
    n = Math.floor(n * (1 + bonus));
  }
  const blocked = Math.min(e.block, n);
  e.block -= blocked;
  const dealt = n - blocked;
  e.hp -= dealt; e.flash = 1;
  g.stats.biggestHit = Math.max(g.stats.biggestHit, dealt);
  fx(g, e, dealt > 0 ? `-${dealt}` : 'Blocked', dealt > 0 ? '#ff4d5e' : '#9fd8e8');
  if (e.thorns && !opts.pierce) hurtPlayer(g, e.thorns, true);
  if (e.hp <= 0 && !e.counted) { e.counted = true; g.stats.kills++; fx(g, e, 'SUNK!', '#ffe45c'); }
  return dealt;
}

function hurtPlayer(g, raw, pierce = false) {
  const c = g.combat;
  let n = raw;
  if (!pierce && c && c.playerGlare > 0) n = Math.floor(n * 1.5);
  if (!pierce && c) { const b = Math.min(c.block, n); c.block -= b; n -= b; }
  if (n > 0) {
    g.hp -= n; g.shake = 1;
    fx(g, 'player', `-${n} HP`, '#ff4d5e');
    if (c && g.relics.includes('valve2') && !c.valveUsed && g.hp > 0 && g.hp < g.maxHp / 2) {
      c.valveUsed = true; g.hp = Math.min(g.maxHp, g.hp + 12); drawCards(g, 2);
      fx(g, 'player', 'Valve! +12 HP', '#7fe07a');
    }
  } else fx(g, 'player', 'Blocked', '#9fd8e8');
  if (g.hp <= 0) { g.hp = 0; g.over = 'sunk'; g.screen = 'over'; }
}

export function cardCost(g, inst) {
  const c = g.combat;
  let cost = CARD_BY_ID[inst.id].cost;
  if (c && g.relics.includes('battery') && c.cardsThisTurn === 2) cost = Math.max(0, cost - 1);
  return cost;
}

export function playCard(g, handIdx, targetIdx = 0) {
  const c = g.combat;
  if (!c || g.screen !== 'combat') return false;
  const inst = c.hand[handIdx];
  if (!inst) return false;
  const card = CARD_BY_ID[inst.id];
  const cost = cardCost(g, inst);
  if (cost > c.energy) { g.message = 'Not enough Energy!'; return false; }
  const alive = c.enemies.filter((e) => e.hp > 0);
  let target = c.enemies[targetIdx];
  if (card.target && (!target || target.hp <= 0)) target = alive[0];
  c.energy -= cost;
  c.hand.splice(handIdx, 1);
  c.selected = -1;
  c.cardsThisTurn++; g.stats.cardsPlayed++;
  if (c.flags.valve && card.id !== 'valve') hurtPlayer(g, 2, true);
  if (c.flags.bubble) c.block += 2;
  const cheapBuff = c.flags.overdrive && card.cost <= 1 ? 3 : 0;
  const ops = inst.up ? upgradedOps(card) : card.ops;
  for (const [kind, n, m] of ops) {
    switch (kind) {
      case 'dmg': if (target) dealDamage(g, target, n + cheapBuff); break;
      case 'dmgSearing': if (target) dealDamage(g, target, n + cheapBuff, { searing:true }); break;
      case 'dmgAll': alive.forEach((e) => dealDamage(g, e, n + cheapBuff)); break;
      case 'dmgIfUndertow': if (target && target.undertow > 0) dealDamage(g, target, n); break;
      case 'dmgPerUndertow': if (target) dealDamage(g, target, n + m * target.undertow); break;
      case 'detonate': if (target) { dealDamage(g, target, n * target.undertow, { pierce:true }); target.undertow = 0; } break;
      case 'block': c.block += n + cheapBuff; fx(g, 'player', `+${n + cheapBuff} Block`, '#4da3ff'); break;
      case 'blockIfAttack':
        if (alive.some((e) => e.intent && e.intent.do === 'attack')) c.block += n; break;
      case 'draw': drawCards(g, n); break;
      case 'energy': c.energy += n; fx(g, 'player', `+${n} Energy`, '#ffb830'); break;
      case 'energyIfGlare': if (target && target.glare > 0) c.energy += n; break;
      case 'energyIfSkills':
        if (c.hand.filter((h) => CARD_BY_ID[h.id].school !== 'tide').length >= 3) c.energy += n; break;
      case 'glare': if (target) { target.glare += n; fx(g, target, `Glare +${n}`, '#ffb830'); } break;
      case 'glareAll': alive.forEach((e) => { e.glare += n; fx(g, e, `Glare +${n}`, '#ffb830'); }); break;
      case 'undertow': if (target) applyUndertow(g, target, n); break;
      case 'undertowAll': alive.forEach((e) => applyUndertow(g, e, n)); break;
      case 'heal': g.hp = Math.min(g.maxHp, g.hp + n); fx(g, 'player', `+${n} HP`, '#7fe07a'); break;
      case 'loseHp': hurtPlayer(g, n, true); break;
      case 'weaken': if (target) target.weak += n; break;
      case 'power': c.powers.push(n); fx(g, 'player', 'POWER!', '#ffe45c'); break;
      case 'discardRandom':
        if (c.hand.length) c.discard.push(c.hand.splice(g.rng.int(0, c.hand.length - 1), 1)[0]); break;
      case 'recycle':
        if (c.discard.length) c.draw.push(c.discard.splice(g.rng.int(0, c.discard.length - 1), 1)[0]); break;
      case 'flag':
        if (n === 'retain6') c.flags.retain = 6;
        else if (n === 'backflow') c.flagsBackflow = true;
        else c.flags[n] = true;
        break;
    }
    if (g.screen === 'over') return true;
  }
  if (card.power || card.exhaust) c.exhaust.push(inst); else c.discard.push(inst);
  checkCombatEnd(g);
  return true;
}

function checkCombatEnd(g) {
  const c = g.combat;
  if (!c || g.screen !== 'combat') return;
  if (c.enemies.every((e) => e.hp <= 0)) {
    if (c.kind === 'boss') { g.over = 'won'; g.screen = 'over'; return; }
    let extra = '';
    if (c.kind === 'elite') {
      const relic = gainRelic(g);
      if (relic) extra = ` Elite dropped the ${relic.name}!`;
    }
    g.message = `Victory!${extra} Choose a card for your deck.`;
    offerReward(g, c.kind);
  }
}

function offerReward(g, source) {
  const pool = REWARD_POOL.filter((c) => source === 'elite' || c.rarity !== 'rare' || g.rng.next() < 0.35);
  const choices = [];
  const copy = [...pool];
  while (choices.length < 3 && copy.length) choices.push(copy.splice(g.rng.int(0, copy.length - 1), 1)[0].id);
  g.reward = { choices, source };
  g.screen = 'reward';
}

export function takeReward(g, idx) {
  if (idx >= 0 && g.reward) g.deck.push({ id: g.reward.choices[idx], up:false });
  else g.hp = Math.min(g.maxHp, g.hp + 4);
  const again = g.reward && g.reward.source === 'elite' && g.relics.includes('blackbox') && !g.reward.second;
  if (again) { offerReward(g, 'elite'); g.reward.second = true; return; }
  g.reward = null; g.screen = 'map';
}

function gainRelic(g) {
  const missing = RELICS.filter((r) => !g.relics.includes(r.id));
  if (!missing.length) return null;
  const relic = g.rng.pick(missing);
  g.relics.push(relic.id);
  return relic;
}

export function endTurn(g) {
  const c = g.combat;
  if (!c || g.screen !== 'combat') return;
  if (c.flags.puffDiscard && c.hand.length) c.discard.push(c.hand.splice(g.rng.int(0, c.hand.length - 1), 1)[0]);
  c.discard.push(...c.hand); c.hand = [];
  // Undertow ticks through Block, then decays by 1
  for (const e of c.enemies) {
    if (e.hp > 0 && e.undertow > 0) {
      e.hp -= e.undertow; e.flash = 1;
      fx(g, e, `Undertow -${e.undertow}`, '#1ce8c8');
      if (e.hp <= 0 && !e.counted) { e.counted = true; g.stats.kills++; }
      e.undertow = Math.max(0, e.undertow - 1);
    }
    if (e.glare > 0) e.glare--;
  }
  checkCombatEnd(g);
  if (g.screen !== 'combat') return;
  // enemies act on their intents
  for (const e of [...c.enemies]) {
    if (e.hp <= 0 || g.screen !== 'combat') continue;
    e.block = 0; // enemy Block lasts through your turn, then clears
    const it = e.intent;
    e.turn++;
    if (e.boss && e.hp / e.maxHp <= 0.30) e.phase3++;
    switch (it.do) {
      case 'attack': {
        const hits = it.hits || 1;
        for (let h = 0; h < hits; h++) hurtPlayer(g, Math.max(0, it.n + e.strength - e.weak));
        break;
      }
      case 'cleanseAttack':
        e.glare = 0; e.undertow = 0; hurtPlayer(g, it.n + e.strength); break;
      case 'block': e.block += it.n; fx(g, e, `+${it.n} Block`, '#4da3ff'); break;
      case 'buff': e.strength += it.n; fx(g, e, `Strength +${it.n}`, '#ffb830'); break;
      case 'glarePlayer': c.playerGlare = (c.playerGlare || 0) + it.n; fx(g, 'player', 'Exposed!', '#c86bff'); break;
      case 'curse': c.discard.push({ id:'spore', up:false }); fx(g, 'player', 'Spore in deck!', '#c86bff'); break;
      case 'ink': c.inkNext = true; fx(g, 'player', 'Inked! Draw -1', '#9a7bff'); break;
      case 'summon': {
        const baby = makeEnemy(g, it.kind); rollIntent(g, baby);
        c.enemies.push(baby); fx(g, baby, 'Summoned!', '#ff8fd8'); break;
      }
      case 'charge': fx(g, e, 'Charging…', '#ffb830'); break;
    }
    e.block = e.intent && e.intent.do === 'block' ? e.block : e.block;
    rollIntent(g, e);
  }
  if (g.screen !== 'combat') return;
  // enemy block clears at the start of their next turn cycle (kept simple: clear now except fresh)
  startPlayerTurn(g);
}

export function restChoice(g, what) {
  if (what === 'heal') {
    g.hp = Math.min(g.maxHp, g.hp + Math.floor(g.maxHp * 0.3));
    if (g.relics.includes('compass')) { g.restMode = 'upgrade'; return; }
    g.screen = 'map';
  } else if (what === 'upgrade') g.restMode = 'upgrade';
}
export function upgradeCard(g, deckIdx) {
  if (g.deck[deckIdx]) g.deck[deckIdx].up = true;
  g.restMode = null; g.screen = 'map';
}

export function eventChoice(g, idx) {
  const ev = g.event; if (!ev) return;
  const effect = ev.choices[idx].effect;
  switch (effect) {
    case 'hpForRelic': {
      g.hp = Math.max(1, g.hp - 8);
      const r = gainRelic(g);
      g.message = r ? `The teeth close. You take the ${r.name}.` : 'The teeth close on nothing.';
      break;
    }
    case 'removeStarter': {
      const i = g.deck.findIndex((d) => CARD_BY_ID[d.id].rarity === 'starter');
      if (i >= 0) g.deck.splice(i, 1);
      g.message = 'Your deck feels lighter.';
      break;
    }
    case 'upgradeRandom': {
      const cands = g.deck.filter((d) => !d.up);
      if (cands.length) g.rng.pick(cands).up = true;
      g.message = 'The glowing route sharpens a card.';
      break;
    }
    case 'heal14': g.hp = Math.min(g.maxHp, g.hp + 14); g.message = 'Salvaged supplies. +14 HP.'; break;
    case 'heal18': g.hp = Math.min(g.maxHp, g.hp + 18); g.message = 'A strange, glowing meal. +18 HP.'; break;
    case 'hpForRare': {
      g.hp = Math.max(1, g.hp - 6);
      const rare = g.rng.pick(REWARD_POOL.filter((c) => c.rarity === 'rare'));
      g.deck.push({ id: rare.id, up:false });
      g.message = `Burned fingers, but you got ${rare.name}!`;
      break;
    }
    case 'maxHp8': g.maxHp += 8; g.hp += 8; g.message = 'Warmth settles in. +8 max HP.'; break;
    case 'swapCards': {
      const i = g.rng.int(0, g.deck.length - 1);
      g.deck.splice(i, 1);
      g.deck.push({ id: g.rng.pick(REWARD_POOL).id, up:false }, { id: g.rng.pick(REWARD_POOL).id, up:false });
      g.message = 'The crabs approve of the trade.';
      break;
    }
  }
  g.event = null; g.screen = 'map';
}
