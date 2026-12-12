// All 29 cards: starter deck, three schools (Tide / Lantern / Oxygen), and a curse.
// Effects are data: a list of ops the combat engine interprets.
// op kinds: dmg, dmgAll, block, draw, energy, glare, glareAll, undertow,
// undertowAll, heal, weaken, power, flag, loseHp, discardRandom, detonate.
export const SCHOOLS = {
  starter: { name: 'Diver', color: '#9fd8e8', dark: '#17384a' },
  tide:    { name: 'Tide', color: '#1ce8c8', dark: '#0a3d3a' },
  lantern: { name: 'Lantern', color: '#ffb830', dark: '#4a3208' },
  oxygen:  { name: 'Oxygen', color: '#7fe07a', dark: '#1d421c' },
  curse:   { name: 'Curse', color: '#c86bff', dark: '#38184d' },
};

export const CARDS = [
  // ---- starter deck (10) ----
  { id:'anchor', name:'Anchor Slam', cost:1, school:'starter', rarity:'starter', icon:'⚓', target:true,
    text:'Deal 6 damage.', ops:[['dmg',6]] },
  { id:'hull', name:'Hull Guard', cost:1, school:'starter', rarity:'starter', icon:'🛡', target:false,
    text:'Gain 5 Block.', ops:[['block',5]] },
  { id:'flare', name:'Lantern Flare', cost:1, school:'starter', rarity:'starter', icon:'🔦', target:true,
    text:'Apply 2 Glare. Draw 1.', ops:[['glare',2],['draw',1]] },
  { id:'puff', name:'Emergency Puff', cost:0, school:'starter', rarity:'starter', icon:'🫧', target:false,
    text:'Gain 1 Energy. Discard 1 at end of turn.', ops:[['energy',1],['flag','puffDiscard']] },

  // ---- Tide: Undertow stacks tick through Block at end of turn ----
  { id:'vortex', name:'Vortex Slash', cost:1, school:'tide', rarity:'common', icon:'🌀', target:true,
    text:'Deal 5. Apply 2 Undertow.', ops:[['dmg',5],['undertow',2]] },
  { id:'surge', name:'Surge Strike', cost:1, school:'tide', rarity:'common', icon:'🌊', target:true,
    text:'Deal 7. If target has Undertow, +4.', ops:[['dmg',7],['dmgIfUndertow',4]] },
  { id:'swell', name:'Deep Swell', cost:1, school:'tide', rarity:'common', icon:'〰', target:true,
    text:'Apply 4 Undertow. Gain 4 Block.', ops:[['undertow',4],['block',4]] },
  { id:'twin', name:'Twin Currents', cost:1, school:'tide', rarity:'common', icon:'♒', target:true,
    text:'Deal 3 twice. Each hit applies 1 Undertow.', ops:[['dmg',3],['undertow',1],['dmg',3],['undertow',1]] },
  { id:'pressure', name:'Trench Pressure', cost:2, school:'tide', rarity:'uncommon', icon:'⬇', target:true,
    text:'Deal 14. +2 per Undertow on target.', ops:[['dmgPerUndertow',14,2]] },
  { id:'detonate', name:'Whirlpool Feast', cost:2, school:'tide', rarity:'uncommon', icon:'🕳', target:true,
    text:'Detonate all Undertow: deal 2× its stacks, then clear.', ops:[['detonate',2]] },
  { id:'spread', name:'Undertow Spread', cost:1, school:'tide', rarity:'common', icon:'≋', target:false,
    text:'Apply 3 Undertow to ALL enemies.', ops:[['undertowAll',3]] },
  { id:'backflow', name:'Backflow Guard', cost:1, school:'tide', rarity:'common', icon:'↩', target:false,
    text:'Gain 7 Block. Next turn: 3 Undertow to a random enemy.', ops:[['block',7],['flag','backflow']] },
  { id:'tsunami', name:'Abyssal Tsunami', cost:3, school:'tide', rarity:'rare', icon:'🌋', target:false,
    text:'Deal 16 to ALL. Apply 3 Undertow to ALL.', ops:[['dmgAll',16],['undertowAll',3]] },
  { id:'resonance', name:'Tide Resonance', cost:1, school:'tide', rarity:'rare', icon:'🔔', target:false, power:true,
    text:'POWER: whenever you apply Undertow, apply 1 more.', ops:[['power','resonance']] },

  // ---- Lantern: Glare makes enemies take +50% damage ----
  { id:'spotlight', name:'Spotlight', cost:1, school:'lantern', rarity:'common', icon:'💡', target:true,
    text:'Apply 2 Glare. Gain 6 Block.', ops:[['glare',2],['block',6]] },
  { id:'flashbang', name:'Flash Burst', cost:0, school:'lantern', rarity:'uncommon', icon:'✨', target:false, exhaust:true,
    text:'Deal 3 to ALL. Apply 2 Glare to ALL. Exhaust.', ops:[['dmgAll',3],['glareAll',2]] },
  { id:'deflect', name:'Shade Deflect', cost:1, school:'lantern', rarity:'common', icon:'☂', target:false,
    text:'Gain 8 Block. If an enemy attacks, +4 Block.', ops:[['block',8],['blockIfAttack',4]] },
  { id:'strobe', name:'Strobe Jab', cost:1, school:'lantern', rarity:'common', icon:'⚡', target:true,
    text:'Deal 6. Enemy attacks for 3 less this turn.', ops:[['dmg',6],['weaken',3]] },
  { id:'bulwark', name:'Golden Bulwark', cost:2, school:'lantern', rarity:'uncommon', icon:'🏮', target:false,
    text:'Gain 13 Block. Keep up to 6 Block next turn.', ops:[['block',13],['flag','retain6']] },
  { id:'filament', name:'Hot Filament', cost:1, school:'lantern', rarity:'uncommon', icon:'🔥', target:true,
    text:'Deal 9. If target has Glare, gain 1 Energy.', ops:[['dmg',9],['energyIfGlare',1]] },
  { id:'beacon', name:'Lighthouse Beacon', cost:2, school:'lantern', rarity:'uncommon', icon:'🗼', target:false,
    text:'Gain 10 Block. Apply 2 Glare to ALL.', ops:[['block',10],['glareAll',2]] },
  { id:'searing', name:'Searing Ray', cost:2, school:'lantern', rarity:'rare', icon:'☀', target:true,
    text:'Deal 15. Glare bonus is doubled for this card.', ops:[['dmgSearing',15]] },
  { id:'eternal', name:'Eternal Lantern', cost:1, school:'lantern', rarity:'rare', icon:'🕯', target:false, power:true,
    text:'POWER: each turn, 1 Glare to a random enemy, gain 3 Block.', ops:[['power','eternal']] },

  // ---- Oxygen: draw, energy, healing, zero-cost chains ----
  { id:'vent', name:'Pressure Vent', cost:1, school:'oxygen', rarity:'common', icon:'💨', target:false,
    text:'Draw 3. Discard 1 at random.', ops:[['draw',3],['discardRandom',1]] },
  { id:'inject', name:'Pure Oxygen', cost:1, school:'oxygen', rarity:'uncommon', icon:'💉', target:false, exhaust:true,
    text:'Heal 6. Draw 1. Exhaust.', ops:[['heal',6],['draw',1]] },
  { id:'valve', name:'Relief Valve', cost:0, school:'oxygen', rarity:'uncommon', icon:'🎛', target:false,
    text:'Gain 2 Energy, draw 1. Later cards this turn cost 2 HP.', ops:[['energy',2],['draw',1],['flag','valve']] },
  { id:'bubble', name:'Bubble Shield', cost:1, school:'oxygen', rarity:'common', icon:'🫧', target:false,
    text:'This turn, each card you play grants 2 Block.', ops:[['flag','bubble']] },
  { id:'breath', name:'Deep Breath', cost:1, school:'oxygen', rarity:'common', icon:'🌬', target:false,
    text:'Draw 2. If 3+ skills in hand, gain 1 Energy.', ops:[['draw',2],['energyIfSkills',1]] },
  { id:'spare', name:'Spare Tank', cost:1, school:'oxygen', rarity:'rare', icon:'🧯', target:false, power:true,
    text:'POWER: draw 1 extra card each turn.', ops:[['power','spare']] },
  { id:'adapt', name:'Pressure Adapt', cost:1, school:'oxygen', rarity:'common', icon:'🧭', target:false,
    text:'Gain 6 Block. Put a discard on top of your deck.', ops:[['block',6],['recycle',1]] },
  { id:'overdrive', name:'Oxygen Overdrive', cost:2, school:'oxygen', rarity:'rare', icon:'🚀', target:false,
    text:'Draw 4. This turn 0–1 cost cards deal/block +3.', ops:[['draw',4],['flag','overdrive']] },
  { id:'limit', name:'Depth Limit', cost:0, school:'oxygen', rarity:'uncommon', icon:'💀', target:false, exhaust:true,
    text:'Lose 4 HP. Gain 2 Energy, draw 2. Exhaust.', ops:[['loseHp',4],['energy',2],['draw',2]] },

  // ---- curse injected by jellyfish ----
  { id:'spore', name:'Paralysis Spore', cost:1, school:'curse', rarity:'curse', icon:'🍄', target:false, exhaust:true,
    text:'Dead weight. Exhausts when played.', ops:[] },
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));
export const STARTER_DECK = ['anchor','anchor','anchor','anchor','hull','hull','hull','hull','flare','puff'];
export const REWARD_POOL = CARDS.filter((c) => !['starter','curse'].includes(c.rarity));

// Upgraded (+) cards: damage/block/heal numbers grow, stacks grow by 1.
export function upgradedOps(card) {
  return card.ops.map(([kind, n, m]) => {
    if (['dmg','dmgAll','block','heal','dmgSearing'].includes(kind)) return [kind, n + 3, m];
    if (['glare','glareAll','undertow','undertowAll'].includes(kind)) return [kind, n + 1, m];
    if (kind === 'dmgPerUndertow') return [kind, n + 4, m];
    if (kind === 'detonate') return [kind, n + 1, m];
    return [kind, n, m];
  });
}
export function cardText(inst) {
  const c = CARD_BY_ID[inst.id];
  return inst.up ? c.text.replace(/\d+/g, (d) => String(+d + ( +d >= 5 ? 3 : 1))) : c.text;
}
