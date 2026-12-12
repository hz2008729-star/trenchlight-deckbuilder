// 11 enemy kinds with readable intent patterns. Each pattern step is one turn:
// {do:'attack',n,hits} {do:'block',n} {do:'buff',n} {do:'glarePlayer',n}
// {do:'curse'} {do:'ink'} {do:'summon',kind} {do:'cleanseAttack',n} {do:'charge'}
export const ENEMIES = {
  jelly: { name:'Glow Jelly', hp:22, kind:'jelly', scale:0.9, color:'#ff8fd8',
    pattern:[{do:'attack',n:7},{do:'curse'},{do:'attack',n:8}] },
  crab: { name:'Ironclaw Hermit', hp:34, kind:'crab', scale:1.0, color:'#ff9a5c',
    pattern:[{do:'block',n:10},{do:'attack',n:12},{do:'attack',n:9}] },
  eel: { name:'High-Voltage Eel', hp:28, kind:'eel', scale:1.0, color:'#ffe45c',
    pattern:[{do:'buff',n:3},{do:'attack',n:5,hits:2},{do:'attack',n:8}] },
  angler: { name:'Abyss Angler', hp:37, kind:'angler', scale:1.1, color:'#6be8ff',
    pattern:[{do:'glarePlayer',n:2},{do:'attack',n:14},{do:'attack',n:10}] },
  octopus: { name:'Mimic Octopus', hp:32, kind:'octopus', scale:1.05, color:'#c86bff',
    pattern:[{do:'ink'},{do:'attack',n:9},{do:'attack',n:7,hits:2}] },
  shark: { name:'Sawtooth Shark', hp:44, kind:'shark', scale:1.2, color:'#b8c8d8', enrage:true,
    pattern:[{do:'attack',n:11},{do:'attack',n:13}] },
  whale: { name:'Ghost Whale', hp:56, kind:'whale', scale:1.35, color:'#8fd0ff',
    pattern:[{do:'attack',n:10},{do:'cleanseAttack',n:16}] },
  // elites
  crown: { name:'Crown Jelly Swarm', hp:49, kind:'jelly', scale:1.45, color:'#ff5ca8', elite:true,
    pattern:[{do:'summon',kind:'jelly'},{do:'attack',n:10},{do:'curse'}] },
  aegis: { name:'Armored Abyss Claw', hp:66, kind:'crab', scale:1.4, color:'#ffb830', elite:true,
    startBlock:20, thorns:2,
    pattern:[{do:'attack',n:13},{do:'block',n:14},{do:'attack',n:16}] },
  wreck: { name:'Runaway Sub Wreck', hp:71, kind:'wreck', scale:1.45, color:'#7fe07a', elite:true,
    pattern:[{do:'charge'},{do:'charge'},{do:'attack',n:26}] },
  // boss: three phases by remaining HP
  leviathan: { name:'Leviathan Eye, Trench God', hp:127, kind:'boss', scale:1.5, color:'#ff4d5e', boss:true,
    pattern:[{do:'attack',n:9,hits:2},{do:'glarePlayer',n:2},{do:'attack',n:16}] },
};

export function bossIntent(enemy) {
  const frac = enemy.hp / enemy.maxHp;
  if (frac > 0.65) return [{do:'attack',n:9,hits:2},{do:'glarePlayer',n:2},{do:'attack',n:16}][enemy.turn % 3];
  if (frac > 0.30) return [{do:'summon',kind:'jelly'},{do:'attack',n:18},{do:'block',n:16}][enemy.turn % 3];
  return { do:'attack', n: 14 + enemy.phase3 * 3 };
}

export function intentLabel(intent) {
  switch (intent.do) {
    case 'attack': return { icon:'⚔', text: intent.hits ? `${intent.n}×${intent.hits}` : `${intent.n}`, color:'#ff4d5e' };
    case 'block': return { icon:'🛡', text:`${intent.n}`, color:'#4da3ff' };
    case 'buff': return { icon:'⬆', text:`+${intent.n}`, color:'#ffb830' };
    case 'glarePlayer': return { icon:'👁', text:`${intent.n}`, color:'#c86bff' };
    case 'curse': return { icon:'🍄', text:'curse', color:'#c86bff' };
    case 'ink': return { icon:'🦑', text:'ink', color:'#9a7bff' };
    case 'summon': return { icon:'🐙', text:'summon', color:'#ff8fd8' };
    case 'cleanseAttack': return { icon:'📡', text:`${intent.n}`, color:'#ff4d5e' };
    case 'charge': return { icon:'⏳', text:'charging', color:'#ffb830' };
    default: return { icon:'?', text:'', color:'#fff' };
  }
}

// Encounter tables by depth row (0 = shallow).
export const ENCOUNTERS = [
  [['jelly'], ['crab'], ['jelly','jelly']],
  [['eel'], ['octopus'], ['crab','jelly']],
  [['angler'], ['shark'], ['eel','jelly']],
  [['whale'], ['angler','jelly'], ['shark','octopus']],
  [['whale','eel'], ['shark','angler']],
];
export const ELITES = ['crown','aegis','wreck'];
