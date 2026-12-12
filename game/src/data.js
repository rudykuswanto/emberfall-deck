// Emberfall Deck — all of the game's content tables: cards, enemies, relics,
// potions and events. Pure data; the rules that use it live in game.js.
// Card effect fields: dmg (per hit), hits, block, draw, energy, burn, weak,
// vuln, strength, heal, exhaust (card leaves the fight), all (hits every enemy).
'use strict';

const CARDS = {
  // --- starting deck ---
  strike:    { name: 'Ember Strike', type: 'attack', rarity: 'starter', cost: 1, icon: '⚔️',
               text: 'Deal <b>{dmg}</b> damage.', dmg: 6, up: { dmg: 9 } },
  guard:     { name: 'Ash Guard', type: 'skill', rarity: 'starter', cost: 1, icon: '🛡️',
               text: 'Gain <b>{block}</b> Block.', block: 5, up: { block: 8 } },
  kindle:    { name: 'Kindle', type: 'attack', rarity: 'starter', cost: 1, icon: '🔥',
               text: 'Deal <b>{dmg}</b> damage. Apply <b>{burn}</b> Burn.', dmg: 4, burn: 2, up: { dmg: 6, burn: 3 } },
  // --- common attacks ---
  twinbrand: { name: 'Twin Brands', type: 'attack', rarity: 'common', cost: 1, icon: '🗡️',
               text: 'Deal <b>{dmg}</b> damage twice.', dmg: 4, hits: 2, up: { dmg: 5 } },
  cinderjab: { name: 'Cinder Jab', type: 'attack', rarity: 'common', cost: 0, icon: '✨',
               text: 'Deal <b>{dmg}</b> damage. Draw <b>{draw}</b> card.', dmg: 3, draw: 1, up: { dmg: 5 } },
  sweep:     { name: 'Hearth Sweep', type: 'attack', rarity: 'common', cost: 1, icon: '🌪️',
               text: 'Deal <b>{dmg}</b> damage to ALL enemies.', dmg: 5, all: true, up: { dmg: 7 } },
  pommel:    { name: 'Pommel Blow', type: 'attack', rarity: 'common', cost: 1, icon: '🔨',
               text: 'Deal <b>{dmg}</b> damage. Apply <b>{weak}</b> Weak.', dmg: 7, weak: 1, up: { dmg: 9, weak: 2 } },
  brandmark: { name: 'Brandmark', type: 'attack', rarity: 'common', cost: 1, icon: '🎯',
               text: 'Deal <b>{dmg}</b> damage. Apply <b>{vuln}</b> Vulnerable.', dmg: 5, vuln: 2, up: { dmg: 7, vuln: 3 } },
  // --- common skills ---
  bulwark:   { name: 'Stone Bulwark', type: 'skill', rarity: 'common', cost: 2, icon: '🧱',
               text: 'Gain <b>{block}</b> Block.', block: 12, up: { block: 16 } },
  sidestep:  { name: 'Smoke Step', type: 'skill', rarity: 'common', cost: 1, icon: '💨',
               text: 'Gain <b>{block}</b> Block. Draw <b>{draw}</b> card.', block: 4, draw: 1, up: { block: 7 } },
  stoke:     { name: 'Stoke the Coals', type: 'skill', rarity: 'common', cost: 0, icon: '♨️',
               text: 'Gain <b>{energy}</b> Energy. Exhaust.', energy: 1, exhaust: true, up: { energy: 2 } },
  soothe:    { name: 'Cooling Salve', type: 'skill', rarity: 'common', cost: 1, icon: '🌿',
               text: 'Heal <b>{heal}</b> HP. Exhaust.', heal: 6, exhaust: true, up: { heal: 10 } },
  // --- uncommon ---
  inferno:   { name: 'Inferno Arc', type: 'attack', rarity: 'uncommon', cost: 2, icon: '☄️',
               text: 'Deal <b>{dmg}</b> damage to ALL enemies. Apply <b>{burn}</b> Burn to ALL.',
               dmg: 8, burn: 2, all: true, up: { dmg: 11, burn: 3 } },
  execution: { name: 'Final Sentence', type: 'attack', rarity: 'uncommon', cost: 2, icon: '⚖️',
               text: 'Deal <b>{dmg}</b> damage.', dmg: 16, up: { dmg: 21 } },
  flurry:    { name: 'Spark Flurry', type: 'attack', rarity: 'uncommon', cost: 1, icon: '🎆',
               text: 'Deal <b>{dmg}</b> damage 3 times.', dmg: 3, hits: 3, up: { dmg: 4 } },
  aegis:     { name: 'Lantern Aegis', type: 'skill', rarity: 'uncommon', cost: 1, icon: '🏮',
               text: 'Gain <b>{block}</b> Block. Gain <b>{energy}</b> Energy.', block: 6, energy: 1, up: { block: 9 } },
  foresight: { name: 'Ember Reading', type: 'skill', rarity: 'uncommon', cost: 1, icon: '🔮',
               text: 'Draw <b>{draw}</b> cards.', draw: 3, up: { draw: 4 } },
  warcry:    { name: 'Bellows Cry', type: 'skill', rarity: 'uncommon', cost: 1, icon: '📯',
               text: 'Gain <b>{strength}</b> Strength. Exhaust.', strength: 2, exhaust: true, up: { strength: 3 } },
  wardance:  { name: 'Wardance', type: 'skill', rarity: 'uncommon', cost: 1, icon: '🌀',
               text: 'Gain <b>{block}</b> Block and <b>{strength}</b> Strength.', block: 5, strength: 1, up: { block: 8 } },
  // --- powers (stay in play, exhaust on use) ---
  heartfire: { name: 'Heartfire', type: 'power', rarity: 'uncommon', cost: 2, icon: '❤️‍🔥',
               text: 'Gain <b>{strength}</b> Strength. Exhaust.', strength: 3, exhaust: true, up: { strength: 4, cost: 1 } },
  ironhide:  { name: 'Ironhide Stance', type: 'power', rarity: 'rare', cost: 2, icon: '🦾',
               text: 'Gain <b>{block}</b> Block. Draw <b>{draw}</b> cards. Exhaust.',
               block: 10, draw: 2, exhaust: true, up: { block: 14, draw: 3 } },
  // --- rare ---
  cataclysm: { name: 'Cataclysm', type: 'attack', rarity: 'rare', cost: 3, icon: '🌋',
               text: 'Deal <b>{dmg}</b> damage to ALL enemies. Apply <b>{burn}</b> Burn to ALL.',
               dmg: 18, burn: 4, all: true, up: { dmg: 24, burn: 5 } },
  phoenix:   { name: 'Phoenix Renewal', type: 'skill', rarity: 'rare', cost: 2, icon: '🦅',
               text: 'Heal <b>{heal}</b> HP. Draw <b>{draw}</b> cards. Exhaust.',
               heal: 12, draw: 2, exhaust: true, up: { heal: 18, draw: 3 } },
  overcharge:{ name: 'Overcharge', type: 'skill', rarity: 'rare', cost: 0, icon: '⚡',
               text: 'Gain <b>{energy}</b> Energy. Draw <b>{draw}</b> cards. Exhaust.',
               energy: 2, draw: 2, exhaust: true, up: { draw: 3 } },
  dragonsbreath: { name: "Wyrm's Breath", type: 'attack', rarity: 'rare', cost: 2, icon: '🐲',
               text: 'Deal <b>{dmg}</b> damage twice. Apply <b>{burn}</b> Burn.',
               dmg: 9, hits: 2, burn: 3, up: { dmg: 12, burn: 4 } },
};

const REWARD_POOL = Object.keys(CARDS).filter((id) => CARDS[id].rarity !== 'starter');

// Enemy moves: { kind: 'attack'|'block'|'buff'|'debuff'|'burn', amount, hits, label }
const ENEMIES = {
  imp:     { name: 'Cinder Imp', art: 'imp', hp: [24, 30], moves: [
             { kind: 'attack', amount: 6 }, { kind: 'attack', amount: 4, hits: 2 },
             { kind: 'debuff', amount: 1, status: 'weak' } ] },
  husk:    { name: 'Ash Husk', art: 'husk', hp: [34, 42], moves: [
             { kind: 'attack', amount: 8 }, { kind: 'block', amount: 8 },
             { kind: 'attack', amount: 11 } ] },
  bat:     { name: 'Sootwing Bat', art: 'bat', hp: [20, 26], moves: [
             { kind: 'attack', amount: 3, hits: 3 }, { kind: 'attack', amount: 7 },
             { kind: 'buff', amount: 2 } ] },
  acolyte: { name: 'Flame Acolyte', art: 'acolyte', hp: [28, 36], moves: [
             { kind: 'burn', amount: 2 }, { kind: 'attack', amount: 9 },
             { kind: 'debuff', amount: 2, status: 'vuln' } ] },
  golem:   { name: 'Kiln Golem', art: 'golem', hp: [52, 62], moves: [
             { kind: 'attack', amount: 11 }, { kind: 'block', amount: 12 },
             { kind: 'attack', amount: 7, hits: 2 } ] },
  wraith:  { name: 'Smoke Wraith', art: 'wraith', hp: [38, 46], moves: [
             { kind: 'attack', amount: 10 }, { kind: 'debuff', amount: 2, status: 'weak' },
             { kind: 'attack', amount: 5, hits: 3 } ] },
  knight:  { name: 'Brazier Knight', art: 'knight', hp: [58, 68], moves: [
             { kind: 'attack', amount: 12 }, { kind: 'block', amount: 14 },
             { kind: 'buff', amount: 3 }, { kind: 'attack', amount: 8, hits: 2 } ] },
  hound:   { name: 'Ember Hound', art: 'hound', hp: [30, 38], moves: [
             { kind: 'attack', amount: 8 }, { kind: 'attack', amount: 5, hits: 2 },
             { kind: 'burn', amount: 1 } ] },
};

const ELITES = {
  furnace: { name: 'The Furnace Twins', art: 'golem', hp: [86, 96], moves: [
             { kind: 'attack', amount: 14 }, { kind: 'attack', amount: 7, hits: 3 },
             { kind: 'block', amount: 16 }, { kind: 'buff', amount: 3 } ] },
  bellkeeper: { name: 'Bellkeeper Vorn', art: 'knight', hp: [92, 102], moves: [
             { kind: 'attack', amount: 16 }, { kind: 'debuff', amount: 2, status: 'vuln' },
             { kind: 'attack', amount: 9, hits: 2 }, { kind: 'block', amount: 18 } ] },
  pyre:    { name: 'Pyre Matriarch', art: 'acolyte', hp: [80, 90], moves: [
             { kind: 'burn', amount: 3 }, { kind: 'attack', amount: 15 },
             { kind: 'attack', amount: 6, hits: 3 }, { kind: 'buff', amount: 2 } ] },
};

const BOSS = { name: 'Ashkar, Keeper of the Last Flame', art: 'boss', hp: [138, 138], moves: [
  { kind: 'attack', amount: 15 }, { kind: 'burn', amount: 3 },
  { kind: 'attack', amount: 9, hits: 3 }, { kind: 'block', amount: 22 },
  { kind: 'buff', amount: 3 }, { kind: 'attack', amount: 20 } ] };

const RELICS = {
  emberheart: { name: 'Ember Heart', icon: '🫀', text: '+1 Energy every turn.' },
  brasskey:   { name: 'Brass Key', icon: '🗝️', text: 'Draw 1 extra card each turn.' },
  warbanner:  { name: 'War Banner', icon: '🚩', text: 'Start each fight with 2 Strength.' },
  stoneidol:  { name: 'Stone Idol', icon: '🗿', text: 'Start each fight with 10 Block.' },
  coinpurse:  { name: 'Coin Purse', icon: '👛', text: 'Gain 25% more gold from fights.' },
  phoenixfeather: { name: 'Phoenix Feather', icon: '🪶', text: 'Heal 6 HP after every fight.' },
  whetstone:  { name: 'Whetstone', icon: '🪨', text: 'Your first Attack each fight deals +6 damage.' },
  lantern:    { name: 'Soul Lantern', icon: '🏮', text: 'Max HP +12, and heal 12 now.' },
};

const POTIONS = {
  flask: { name: 'Fire Flask', icon: '🧪', text: 'Deal 14 damage to a random enemy.' },
  tonic: { name: 'Guard Tonic', icon: '🍶', text: 'Gain 14 Block.' },
  elixir:{ name: 'Ember Elixir', icon: '⚗️', text: 'Gain 2 Energy and draw 2 cards.' },
};

const EVENTS = [
  { id: 'shrine', icon: '⛩️', title: 'The Smouldering Shrine',
    body: 'A shrine of black glass still glows from within. Offerings of coin and ash cover its steps, and something inside the glass seems to breathe.',
    options: [
      { label: 'Offer 40 gold', detail: 'Gain a random relic.', cost: 40, effect: 'relic' },
      { label: 'Press your palm to the glass', detail: 'Lose 8 HP. Upgrade a random card.', effect: 'upgrade' },
      { label: 'Walk away', detail: 'Nothing happens.', effect: 'none' } ] },
  { id: 'forge', icon: '⚒️', title: 'The Abandoned Forge',
    body: 'The forge is cold, but one coal in the heart of it refuses to die. Your blade hums faintly as you approach, as if it remembers this place.',
    options: [
      { label: 'Reforge a card', detail: 'Upgrade a card of your choice.', effect: 'upgradeChoose' },
      { label: 'Melt down a card', detail: 'Remove a card from your deck. Gain 50 gold.', effect: 'removeGold' },
      { label: 'Rest by the coal', detail: 'Heal 14 HP.', effect: 'heal' } ] },
  { id: 'gambler', icon: '🎲', title: 'The Ash Gambler',
    body: 'A figure in a soot-grey coat shuffles a deck of bone-white cards. "One draw, climber. The tower loves a wager almost as much as I do."',
    options: [
      { label: 'Wager 30 gold', detail: '50% chance to win 90 gold.', cost: 30, effect: 'gamble' },
      { label: 'Draw a card instead', detail: 'Add a random rare card to your deck. Lose 6 HP.', effect: 'rareCard' },
      { label: 'Decline politely', detail: 'Nothing happens.', effect: 'none' } ] },
  { id: 'library', icon: '📚', title: 'The Burned Library',
    body: 'Rows of shelves stand as charcoal skeletons, yet a few books survived inside a lead-lined cabinet — manuals of the old tower wardens.',
    options: [
      { label: 'Study the manuals', detail: 'Add 2 random uncommon cards to your deck.', effect: 'twoCards' },
      { label: 'Take the warden’s key', detail: 'Gain a random relic. Lose 10 HP.', effect: 'relicHurt' },
      { label: 'Leave the ashes be', detail: 'Heal 8 HP.', effect: 'healSmall' } ] },
];

const NODE_TYPES = {
  battle: { icon: '⚔️', label: 'Battle' },
  elite:  { icon: '💀', label: 'Elite' },
  rest:   { icon: '🔥', label: 'Rest Site' },
  shop:   { icon: '🛒', label: 'Shop' },
  event:  { icon: '❓', label: 'Mystery' },
  boss:   { icon: '👑', label: 'THE BOSS' },
  start:  { icon: '🚪', label: 'Entrance' },
};
