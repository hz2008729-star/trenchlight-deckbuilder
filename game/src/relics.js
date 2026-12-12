// 8 relics (passive build-changers) and 4 two-choice deep-sea events.
export const RELICS = [
  { id:'bell', name:'Brass Ship Bell', icon:'🔔', text:'First turn of each combat: +1 Energy.' },
  { id:'umbrella', name:'Glow Jelly Umbrella', icon:'☂', text:'Applying Undertow grants 2 Block.' },
  { id:'mirror', name:'Old Search Mirror', icon:'🪞', text:'Glare bonus is +75% instead of +50%.' },
  { id:'valve2', name:'Twin Oxygen Valve', icon:'🎛', text:'Once per combat below half HP: heal 12, draw 2.' },
  { id:'compass', name:'Wreck Compass', icon:'🧭', text:'Rest sites heal a little AND upgrade a card.' },
  { id:'battery', name:'Eel Battery', icon:'🔋', text:'Your 3rd card each turn costs 1 less.' },
  { id:'pearl', name:'Trench Pearl', icon:'🦪', text:'Combat start: 4 Block per 5 cards in deck.' },
  { id:'blackbox', name:'Deep Black Box', icon:'⬛', text:'Elites and chests grant an extra card choice.' },
];
export const RELIC_BY_ID = Object.fromEntries(RELICS.map((r) => [r.id, r]));

export const EVENTS = [
  { id:'shrine', title:'A Shrine of Teeth', icon:'🦷',
    body:'A ring of fossil teeth hums around a black pearl. The water here feels watched.',
    choices:[
      { label:'Offer 8 HP — take a relic', effect:'hpForRelic' },
      { label:'Pray — remove a starter card', effect:'removeStarter' },
    ] },
  { id:'wreck', title:'The Drowned Library', icon:'📚',
    body:'Waterlogged charts drift in a sunken cabin. One page still glows with a route downward.',
    choices:[
      { label:'Study it — upgrade a random card', effect:'upgradeRandom' },
      { label:'Salvage — heal 14 HP', effect:'heal14' },
    ] },
  { id:'vent', title:'Black Smoker Vent', icon:'🌋',
    body:'Superheated water boils from the rock. Something metallic glints in the plume.',
    choices:[
      { label:'Reach in — lose 6 HP, gain a rare card', effect:'hpForRare' },
      { label:'Warm your hands — gain 8 max HP', effect:'maxHp8' },
    ] },
  { id:'whalefall', title:'Whale Fall Feast', icon:'🐋',
    body:'A fallen giant feeds a whole glowing city. The crabs make room for you, warily.',
    choices:[
      { label:'Eat — heal 18 HP', effect:'heal18' },
      { label:'Trade — swap a card for 2 random cards', effect:'swapCards' },
    ] },
];
