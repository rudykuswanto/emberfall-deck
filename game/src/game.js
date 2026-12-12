// Emberfall Deck — a complete roguelike deckbuilder in the browser.
// Climb a burning tower room by room: fight with a hand of cards and a pool
// of Energy, read each enemy's Intent, draft new cards after every victory,
// rest, shop, gamble at strange shrines, collect relics, and face Ashkar,
// Keeper of the Last Flame, at the top. Lose and the tower keeps your deck.
// Controls: mouse (click cards, then click a target) and keyboard
// (1-9 play a card, E end turn, D view deck, Esc cancel / close).
'use strict';

/* ============================== utilities ============================== */
const $ = (sel) => document.querySelector(sel);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
let rng = mulberry32(1);
const rand = (lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));
const pick = (arr) => arr[Math.floor(rng() * arr.length)];
function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ============================== sound ============================== */
let audioCtx = null, soundOn = true;
function tone(freq, dur, type, vol, slideTo) {
  if (!soundOn) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = type || 'triangle'; o.frequency.value = freq;
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, audioCtx.currentTime + dur);
    g.gain.setValueAtTime(vol || 0.08, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + dur);
    o.connect(g).connect(audioCtx.destination); o.start(); o.stop(audioCtx.currentTime + dur);
  } catch (e) { /* audio is optional decoration */ }
}
const sfx = {
  play: () => tone(520, 0.12, 'triangle', 0.07, 780),
  hit: () => tone(160, 0.16, 'sawtooth', 0.06, 70),
  block: () => tone(300, 0.14, 'sine', 0.09, 420),
  hurt: () => tone(220, 0.22, 'sawtooth', 0.07, 110),
  coin: () => { tone(950, 0.09, 'square', 0.04); setTimeout(() => tone(1420, 0.14, 'square', 0.04), 80); },
  win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.24, 'triangle', 0.08), i * 130)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'triangle', 0.08), i * 170)),
  click: () => tone(700, 0.06, 'sine', 0.05),
};

/* ============================== run state ============================== */
const FLOORS = 12; // normal floors, then the boss floor on top
let run = null;    // persistent run: hp, gold, deck, relics, map position
let combat = null; // active fight, or null between rooms
let screenName = 'title';
let shopState = null, rewardState = null, eventState = null, pickState = null;

function starterDeck() {
  return ['strike', 'strike', 'strike', 'strike', 'guard', 'guard', 'guard', 'guard', 'kindle', 'kindle']
    .map((id) => ({ id, up: false }));
}
function newRun(seed) {
  rng = mulberry32(seed);
  run = {
    seed, hp: 80, maxhp: 80, gold: 99, deck: starterDeck(),
    relics: [], potions: ['flask', null], map: generateMap(), pos: null,
    kills: 0, cardsPlayed: 0, goldEarned: 0, roomsCleared: 0,
  };
  combat = null; shopState = rewardState = eventState = pickState = null;
}
const hasRelic = (id) => run.relics.includes(id);
function gainGold(n) {
  if (hasRelic('coinpurse')) n = Math.round(n * 1.25);
  run.gold += n; run.goldEarned += n; return n;
}
function healPlayer(n) {
  const before = run.hp;
  run.hp = clamp(run.hp + n, 0, run.maxhp);
  return run.hp - before;
}
function addRelic(id) {
  if (hasRelic(id)) { gainGold(60); return 'Already owned — sold for 60 gold.'; }
  run.relics.push(id);
  if (id === 'lantern') { run.maxhp += 12; healPlayer(12); }
  return RELICS[id].name + ' — ' + RELICS[id].text;
}
function randomRelic() {
  const unowned = Object.keys(RELICS).filter((id) => !hasRelic(id));
  return unowned.length ? pick(unowned) : null;
}
function randomCardId(rareBoost) {
  const roll = rng() + (rareBoost || 0);
  const rarity = roll > 0.93 ? 'rare' : roll > 0.62 ? 'uncommon' : 'common';
  return pick(REWARD_POOL.filter((id) => CARDS[id].rarity === rarity));
}

/* ============================== the map ============================== */
function generateMap() {
  const rows = [];
  for (let r = 0; r < FLOORS; r++) {
    const count = r === 0 ? 3 : rand(3, 4);
    const row = [];
    for (let c = 0; c < count; c++) {
      let type;
      if (r === 0) type = 'battle';
      else if (r === FLOORS - 1) type = pick(['rest', 'shop', 'rest']);
      else if (r === 5) type = pick(['elite', 'rest', 'battle', 'event']);
      else {
        const roll = rng();
        type = roll < 0.46 ? 'battle' : roll < 0.58 ? 'event' : roll < 0.70 ? 'elite'
          : roll < 0.84 ? 'rest' : 'shop';
      }
      row.push({ type, row: r, col: c, edges: [], done: false });
    }
    rows.push(row);
  }
  rows.push([{ type: 'boss', row: FLOORS, col: 0, edges: [], done: false }]);
  for (let r = 0; r < FLOORS; r++) {
    const next = rows[r + 1];
    rows[r].forEach((node, c) => {
      const frac = rows[r].length === 1 ? 0.5 : c / (rows[r].length - 1);
      const targets = new Set();
      next.forEach((n, nc) => {
        const nfrac = next.length === 1 ? 0.5 : nc / (next.length - 1);
        if (Math.abs(nfrac - frac) <= 0.34) targets.add(nc);
      });
      if (!targets.size) targets.add(Math.round(frac * (next.length - 1)));
      node.edges = [...targets].sort((a, b) => a - b);
    });
    // guarantee every node above is reachable from somewhere below
    next.forEach((n, nc) => {
      if (!rows[r].some((node) => node.edges.includes(nc))) {
        const frac = next.length === 1 ? 0.5 : nc / (next.length - 1);
        const below = rows[r][Math.round(frac * (rows[r].length - 1))];
        below.edges = [...new Set([...below.edges, nc])].sort((a, b) => a - b);
      }
    });
  }
  return rows;
}
function availableNodes() {
  if (!run.pos) return run.map[0].map((n) => ({ row: 0, col: n.col }));
  const here = run.map[run.pos.row][run.pos.col];
  return here.edges.map((col) => ({ row: run.pos.row + 1, col }));
}
const isAvailable = (row, col) => availableNodes().some((n) => n.row === row && n.col === col);
const currentFloor = () => (run.pos ? run.pos.row + 2 : 1);

/* ============================== cards ============================== */
function cardValues(inst) {
  const def = CARDS[inst.id];
  const v = { ...def };
  if (inst.up && def.up) Object.assign(v, def.up);
  return v;
}
function cardText(inst) {
  const v = cardValues(inst);
  return v.text.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '');
}
function cardHTML(inst, opts) {
  opts = opts || {};
  const v = cardValues(inst);
  const classes = ['card', v.type, inst.up ? 'upgraded' : '', opts.classes || ''].join(' ');
  return `<div class="${classes}" ${opts.attrs || ''} title="${esc(v.name)}">
    <div class="cost">${v.cost}</div>
    ${opts.key ? `<div class="keyhint">${opts.key}</div>` : ''}
    <div class="cname">${esc(v.name)}${inst.up ? ' +' : ''}</div>
    <div class="cart">${v.icon}</div>
    <div class="ctype">${v.type}</div>
    <div class="ctext">${cardText(inst)}</div>
    <div class="rarity">${v.rarity}</div>
  </div>`;
}

/* ============================== combat ============================== */
function makeEnemy(def, floorScale) {
  const hp = rand(def.hp[0], def.hp[1]) + floorScale;
  return {
    name: def.name, art: def.art, moves: def.moves, hp, maxhp: hp,
    block: 0, burn: 0, weak: 0, vuln: 0, str: 0, intent: null, moveIdx: rand(0, def.moves.length - 1),
  };
}
function chooseIntent(enemy) {
  enemy.moveIdx = (enemy.moveIdx + rand(1, enemy.moves.length)) % enemy.moves.length;
  enemy.intent = enemy.moves[enemy.moveIdx];
}
function intentLabel(enemy) {
  const m = enemy.intent;
  if (!m) return '';
  if (m.kind === 'attack') {
    let amt = m.amount + enemy.str;
    if (enemy.weak > 0) amt = Math.floor(amt * 0.75);
    return { cls: '', text: `⚔️ Intent: Attack ${amt}${m.hits ? ' × ' + m.hits : ''}` };
  }
  if (m.kind === 'block') return { cls: 'safe', text: `🛡️ Intent: Block ${m.amount}` };
  if (m.kind === 'buff') return { cls: 'buff', text: `⬆️ Intent: +${m.amount} Strength` };
  if (m.kind === 'burn') return { cls: '', text: `🔥 Intent: Burn ${m.amount}` };
  return { cls: 'buff', text: `💜 Intent: ${m.status === 'weak' ? 'Weak' : 'Vulnerable'} ${m.amount}` };
}
function startCombat(nodeType) {
  const floor = run.pos ? run.pos.row : 0;
  let enemies;
  if (nodeType === 'boss') enemies = [makeEnemy(BOSS, 0)];
  else if (nodeType === 'elite') enemies = [makeEnemy(pick(Object.values(ELITES)), Math.floor(floor / 3))];
  else if (floor >= 3 && rng() < 0.55) {
    const pool = Object.values(ENEMIES);
    enemies = [makeEnemy(pick(pool), Math.floor(floor / 3)), makeEnemy(pick(pool), Math.floor(floor / 3))];
  } else enemies = [makeEnemy(pick(Object.values(ENEMIES)), Math.floor(floor / 3))];
  enemies.forEach(chooseIntent);
  combat = {
    nodeType, enemies, turn: 1, busy: false, selected: null,
    draw: shuffle(run.deck.map((c) => ({ ...c }))), hand: [], discard: [], exhausted: [],
    energy: 0, maxEnergy: 3 + (hasRelic('emberheart') ? 1 : 0),
    block: hasRelic('stoneidol') ? 10 : 0, str: hasRelic('warbanner') ? 2 : 0,
    weak: 0, vuln: 0, burn: 0, firstAttackUsed: false,
    log: [nodeType === 'boss' ? 'Ashkar rises from the last flame…' :
          nodeType === 'elite' ? 'An elite guardian bars the way!' : 'The tower sends its guardians.'],
  };
  beginPlayerTurn(true);
  showScreen('combat');
}
function drawCards(n) {
  for (let i = 0; i < n; i++) {
    if (!combat.draw.length) {
      if (!combat.discard.length) return;
      combat.draw = shuffle(combat.discard); combat.discard = [];
      logCombat('Discard pile shuffled into the deck.');
    }
    if (combat.hand.length < 10) combat.hand.push(combat.draw.pop());
  }
}
function logCombat(msg) {
  combat.log.unshift(msg);
  combat.log = combat.log.slice(0, 5);
}
function beginPlayerTurn(first) {
  if (!first) combat.block = 0;
  if (combat.burn > 0) {
    run.hp -= combat.burn;
    logCombat(`Burn sears you for ${combat.burn}.`);
    combat.burn -= 1;
    if (run.hp <= 0) { run.hp = 0; return defeat(); }
  }
  combat.energy = combat.maxEnergy;
  combat.selected = null;
  drawCards(5 + (hasRelic('brasskey') ? 1 : 0));
  if (!first) logCombat(`— Turn ${combat.turn} —`);
}
const aliveEnemies = () => combat.enemies.filter((e) => e.hp > 0);
function damageEnemy(enemy, base, source) {
  let amt = base;
  if (source === 'card') {
    amt += combat.str;
    if (combat.weak > 0) amt = Math.floor(amt * 0.75);
  }
  if (enemy.vuln > 0) amt = Math.floor(amt * 1.5);
  const blocked = Math.min(enemy.block, amt);
  enemy.block -= blocked;
  const dealt = amt - blocked;
  enemy.hp -= dealt;
  floatNumber(enemy, dealt > 0 ? '-' + dealt : 'Blocked', dealt > 0 ? '' : 'blocked');
  if (dealt > 0) sfx.hit(); else sfx.block();
  markHit(enemy);
  if (enemy.hp <= 0 && !enemy.counted) { enemy.counted = true; run.kills++; logCombat(`${enemy.name} crumbles to ash!`); }
  return dealt;
}
function damagePlayer(base, attacker) {
  let amt = base + (attacker ? attacker.str : 0);
  if (attacker && attacker.weak > 0) amt = Math.floor(amt * 0.75);
  if (combat.vuln > 0) amt = Math.floor(amt * 1.5);
  const blocked = Math.min(combat.block, amt);
  combat.block -= blocked;
  const dealt = amt - blocked;
  run.hp -= dealt;
  floatNumber('hero', dealt > 0 ? '-' + dealt : 'Blocked', dealt > 0 ? '' : 'blocked');
  if (dealt > 0) sfx.hurt(); else sfx.block();
  markHit('hero');
  return dealt;
}
function playCard(handIdx, target) {
  if (!combat || combat.busy) return;
  const inst = combat.hand[handIdx];
  if (!inst) return;
  const v = cardValues(inst);
  if (v.cost > combat.energy) { toast('Not enough Energy!'); return; }
  const needsTarget = v.type === 'attack' && !v.all;
  if (needsTarget && !target) {
    const alive = aliveEnemies();
    if (alive.length === 1) target = alive[0];
    else { combat.selected = handIdx; renderCombat(); return; }
  }
  combat.energy -= v.cost;
  combat.hand.splice(handIdx, 1);
  combat.selected = null;
  run.cardsPlayed++;
  sfx.play();
  const targets = v.all ? aliveEnemies() : (target ? [target] : []);
  if (v.dmg) {
    let bonus = 0;
    if (hasRelic('whetstone') && !combat.firstAttackUsed) bonus = 6;
    combat.firstAttackUsed = true;
    for (let h = 0; h < (v.hits || 1); h++)
      targets.forEach((e) => { if (e.hp > 0) damageEnemy(e, v.dmg + (h === 0 ? bonus : 0), 'card'); });
    logCombat(`${v.name} strikes for ${v.dmg}${v.hits ? ' × ' + v.hits : ''}.`);
  }
  targets.forEach((e) => {
    if (e.hp <= 0) return;
    if (v.burn) e.burn += v.burn;
    if (v.weak) e.weak += v.weak;
    if (v.vuln) e.vuln += v.vuln;
  });
  if (v.block) { combat.block += v.block; sfx.block(); logCombat(`You gain ${v.block} Block.`); }
  if (v.strength) { combat.str += v.strength; logCombat(`Strength +${v.strength}.`); }
  if (v.heal) { const healed = healPlayer(v.heal); floatNumber('hero', '+' + healed, 'heal'); logCombat(`You heal ${healed} HP.`); }
  if (v.energy) combat.energy += v.energy;
  if (v.draw) drawCards(v.draw);
  (v.exhaust ? combat.exhausted : combat.discard).push(inst);
  renderCombat();
  if (!aliveEnemies().length) setTimeout(combatWon, 650);
}
function usePotion(slot) {
  if (!combat || combat.busy || !run.potions[slot]) return;
  const id = run.potions[slot];
  run.potions[slot] = null;
  sfx.play();
  if (id === 'flask') {
    const alive = aliveEnemies();
    if (alive.length) damageEnemy(pick(alive), 14, 'potion');
    logCombat('Fire Flask shatters!');
  } else if (id === 'tonic') { combat.block += 14; logCombat('Guard Tonic: +14 Block.'); }
  else if (id === 'elixir') { combat.energy += 2; drawCards(2); logCombat('Ember Elixir surges through you.'); }
  renderCombat();
  if (!aliveEnemies().length) setTimeout(combatWon, 650);
}
function endTurn() {
  if (!combat || combat.busy) return;
  combat.busy = true;
  combat.selected = null;
  combat.discard.push(...combat.hand);
  combat.hand = [];
  aliveEnemies().forEach((e) => { e.weak = Math.max(0, e.weak - 1); e.vuln = Math.max(0, e.vuln - 1); });
  renderCombat();
  setTimeout(enemyPhase, 420);
}
function enemyPhase() {
  if (!combat) return;
  // Burn ticks before the guardians act, ignoring Block.
  aliveEnemies().forEach((e) => {
    if (e.burn > 0) {
      e.hp -= e.burn;
      floatNumber(e, '-' + e.burn + ' 🔥', '');
      logCombat(`${e.name} burns for ${e.burn}.`);
      e.burn -= 1;
      if (e.hp <= 0 && !e.counted) { e.counted = true; run.kills++; }
    }
    e.block = 0;
  });
  renderCombat();
  if (!aliveEnemies().length) { setTimeout(combatWon, 650); return; }
  const actors = aliveEnemies();
  let i = 0;
  const actNext = () => {
    if (!combat) return;
    if (run.hp <= 0) return defeat();
    if (i >= actors.length) {
      combat.weak = Math.max(0, combat.weak - 1);
      combat.vuln = Math.max(0, combat.vuln - 1);
      combat.turn++;
      combat.busy = false;
      aliveEnemies().forEach(chooseIntent);
      beginPlayerTurn(false);
      renderCombat();
      return;
    }
    const e = actors[i++];
    if (e.hp > 0) enemyAct(e);
    renderCombat();
    setTimeout(actNext, 620);
  };
  setTimeout(actNext, 380);
}
function enemyAct(e) {
  const m = e.intent;
  if (m.kind === 'attack') {
    for (let h = 0; h < (m.hits || 1); h++) damagePlayer(m.amount, e);
    logCombat(`${e.name} attacks${m.hits ? ' ' + m.hits + ' times' : ''}!`);
  } else if (m.kind === 'block') { e.block += m.amount; logCombat(`${e.name} braces (+${m.amount} Block).`); }
  else if (m.kind === 'buff') { e.str += m.amount; logCombat(`${e.name} grows stronger (+${m.amount} Strength).`); }
  else if (m.kind === 'burn') { combat.burn += m.amount; logCombat(`${e.name} sets you ablaze (Burn ${m.amount}).`); }
  else if (m.status === 'weak') { combat.weak += m.amount; logCombat(`${e.name} weakens you.`); }
  else { combat.vuln += m.amount; logCombat(`${e.name} exposes your guard (Vulnerable).`); }
}
function combatWon() {
  if (!combat) return;
  const nodeType = combat.nodeType;
  combat = null;
  run.roomsCleared++;
  if (hasRelic('phoenixfeather')) healPlayer(6);
  if (nodeType === 'boss') return victory();
  const baseGold = nodeType === 'elite' ? rand(38, 55) : rand(14, 26);
  const gold = gainGold(baseGold);
  sfx.coin();
  let relicNote = '';
  if (nodeType === 'elite') {
    const id = randomRelic();
    if (id) relicNote = 'Relic claimed: ' + addRelic(id);
  }
  let potionNote = '';
  if (rng() < 0.35) {
    const slot = run.potions.indexOf(null);
    if (slot >= 0) {
      const id = pick(Object.keys(POTIONS));
      run.potions[slot] = id;
      potionNote = `Found a ${POTIONS[id].name} ${POTIONS[id].icon}`;
    }
  }
  rewardState = {
    gold, relicNote, potionNote,
    choices: [randomCardId(nodeType === 'elite' ? 0.12 : 0),
              randomCardId(nodeType === 'elite' ? 0.12 : 0),
              randomCardId(nodeType === 'elite' ? 0.12 : 0)].map((id) => ({ id, up: false })),
  };
  showScreen('reward');
}
function defeat() {
  run.hp = Math.max(0, run.hp);
  combat = null;
  sfx.lose();
  showScreen('defeat');
}
function victory() {
  sfx.win();
  showScreen('victory');
}
function finishRoom() {
  // mark the room the player just cleared and return to the map
  if (run.pos) run.map[run.pos.row][run.pos.col].done = true;
  showScreen('map');
}

/* ============================== rendering ============================== */
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => t.classList.remove('show'), 2400);
}
function renderTopbar() {
  const floor = !run.pos ? 1 : (screenName === 'map' ? Math.min(run.pos.row + 2, FLOORS + 1) : run.pos.row + 1);
  $('#topbar').innerHTML = `
    <span class="brand">🔥 EMBERFALL DECK</span>
    <span id="hpwrap">❤️ <span id="hpbar"><div id="hpfill" style="width:${clamp(run.hp / run.maxhp * 100, 0, 100)}%"></div></span>
      <b>${run.hp}/${run.maxhp}</b></span>
    <span class="stat">🪙 <b>${run.gold}</b> gold</span>
    <span class="stat">🗼 Floor <b>${floor}/${FLOORS + 1}</b></span>
    <span id="relics">${run.relics.map((id) =>
      `<span class="relic" title="${esc(RELICS[id].name)} — ${esc(RELICS[id].text)}">${RELICS[id].icon}</span>`).join('')}</span>
    <span class="spacer"></span>
    <button class="topbtn" onclick="showDeck()">🂠 Deck (${run.deck.length})</button>
    <button class="topbtn" onclick="showHelp()">? How to play</button>
    <button class="topbtn" onclick="toggleSound()">${soundOn ? '🔊' : '🔇'}</button>`;
}
function toggleSound() { soundOn = !soundOn; renderTopbar(); if (soundOn) sfx.click(); }
function showScreen(name) {
  screenName = name;
  renderTopbar();
  ({ title: renderTitle, map: renderMap, combat: renderCombat, reward: renderReward,
     rest: renderRest, shop: renderShop, event: renderEvent,
     victory: () => renderEnd(true), defeat: () => renderEnd(false) })[name]();
  renderTopbar();
}

function renderTitle() {
  const preview = [{ id: 'dragonsbreath', up: true }, { id: 'aegis', up: false }, { id: 'cataclysm', up: false }];
  $('#screen').innerHTML = `
  <div id="title-screen">
    <div class="hero-art">${ART.hero()}</div>
    <div class="boss-art">${ART.boss()}</div>
    <div class="subtitle">— A ROGUELIKE DECKBUILDER —</div>
    <h1 class="title">EMBERFALL<br>DECK</h1>
    <p class="subtitle">Climb the burning tower. Draft your deck. Douse the Last Flame.</p>
    <div id="title-cards">${preview.map((c, i) =>
      cardHTML(c, { attrs: `style="--tilt:${(i - 1) * 5}deg"` })).join('')}</div>
    <button class="bigbtn" onclick="startRun()">⚔️ Begin the Climb</button>
    <div class="howto">
      <span><b>13 floors</b> of branching rooms</span>
      <span><b>25 cards</b> to draft &amp; upgrade</span>
      <span><b>Relics, potions</b> &amp; a boss at the top</span>
    </div>
    <div class="howto" style="margin-top:8px"><span>Mouse or keys <b>1–9</b> play cards · <b>E</b> end turn · <b>D</b> deck</span></div>
  </div>`;
}
function startRun() {
  sfx.click();
  newRun((Math.random() * 1e9) >>> 0);
  showScreen('map');
  toast('Choose your first room, climber.');
}

function nodeXY(node) {
  const row = run.map[node.row];
  const x = row.length === 1 ? 475 : 95 + (node.col / (row.length - 1)) * 760;
  const y = 692 - node.row * 53;
  return { x, y };
}
function renderMap() {
  let lines = '';
  run.map.forEach((row) => row.forEach((node) => {
    const a = nodeXY(node);
    node.edges.forEach((col) => {
      const b = nodeXY(run.map[node.row + 1][col]);
      const lit = run.pos && run.pos.row === node.row && run.pos.col === node.col;
      lines += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"
        stroke="${lit ? '#ffb15e' : 'rgba(240,196,145,.34)'}" stroke-width="${lit ? 4 : 2.5}"
        stroke-dasharray="7 7" stroke-linecap="round"/>`;
    });
  }));
  const nodes = run.map.flat().map((node) => {
    const { x, y } = nodeXY(node);
    const avail = isAvailable(node.row, node.col);
    const current = run.pos && run.pos.row === node.row && run.pos.col === node.col;
    const cls = ['map-node', node.type === 'boss' ? 'boss' : '', node.done ? 'done' : '',
                 current ? 'current' : '', avail ? 'available' : ''].join(' ');
    return `<button class="${cls}" style="left:${x}px;top:${y}px"
      ${avail ? `onclick="enterNode(${node.row},${node.col})"` : 'disabled'}
      title="${NODE_TYPES[node.type].label} — floor ${node.row + 1}">
      ${NODE_TYPES[node.type].icon}${(avail || current || node.type === 'boss') ? `<span class="nlabel">${NODE_TYPES[node.type].label}</span>` : ''}</button>`;
  }).join('');
  $('#screen').innerHTML = `
  <div id="map-screen">
    <div id="map-side">
      <h2>The Tower Map</h2>
      <p>Every room is a choice. Battles earn cards and gold, elites guard relics,
      rest sites mend or sharpen your deck — and at the very top, <b style="color:#ffb15e">Ashkar</b>
      keeps the Last Flame.</p>
      <p style="margin-top:12px">Pick a <b style="color:#ffd98a">glowing room</b> to climb.</p>
      <div class="legend">
        ${Object.entries(NODE_TYPES).filter(([k]) => k !== 'start')
          .map(([, v]) => `<span><i>${v.icon}</i> ${v.label}</span>`).join('')}
      </div>
      <p style="margin-top:20px">❤️ ${run.hp}/${run.maxhp} &nbsp;·&nbsp; 🪙 ${run.gold} gold<br>
      🂠 ${run.deck.length} cards in deck &nbsp;·&nbsp; 💀 ${run.kills} foes felled</p>
    </div>
    <div id="map-board">
      <svg id="map-svg" viewBox="0 0 1000 746" preserveAspectRatio="none">${lines}</svg>
      ${nodes}
    </div>
  </div>`;
}
function enterNode(row, col) {
  if (!isAvailable(row, col)) return;
  run.pos = { row, col };
  const type = run.map[row][col].type;
  sfx.click();
  if (type === 'battle' || type === 'elite' || type === 'boss') startCombat(type);
  else if (type === 'rest') showScreen('rest');
  else if (type === 'shop') { shopState = makeShop(); showScreen('shop'); }
  else if (type === 'event') { eventState = { event: pick(EVENTS), result: null }; showScreen('event'); }
}

/* ---------- combat screen ---------- */
function badgesHTML(f, isHero) {
  const b = [];
  if (f.block > 0) b.push(`<span class="badge block">🛡️ Block ${f.block}</span>`);
  if (f.str > 0) b.push(`<span class="badge str">💪 Strength ${f.str}</span>`);
  if (f.burn > 0) b.push(`<span class="badge burn">🔥 Burn ${f.burn}</span>`);
  if (f.weak > 0) b.push(`<span class="badge weak">💜 Weak ${f.weak}</span>`);
  if (f.vuln > 0) b.push(`<span class="badge vuln">🎯 Vulnerable ${f.vuln}</span>`);
  return `<div class="badges">${b.join('') || '<span class="badge" style="opacity:.45">no effects</span>'}</div>`;
}
function fighterHTML(enemy, idx, total) {
  const x = total === 1 ? 800 : 640 + idx * 330;
  const intent = intentLabel(enemy);
  const targetable = combat.selected !== null && enemy.hp > 0;
  return `<div class="fighter ${targetable ? 'targetable' : ''}" id="fighter-${idx}"
      style="left:${x}px" ${targetable ? `onclick="playCard(${combat.selected}, combat.enemies[${idx}])"` : ''}>
    ${enemy.hp > 0 ? `<div class="intent ${intent.cls}">${intent.text}</div>` : '<div class="intent safe">💀 Slain</div>'}
    <div class="art" style="${enemy.hp <= 0 ? 'opacity:.25;filter:grayscale(1)' : ''}">${ART[enemy.art]()}</div>
    <div class="fname">${esc(enemy.name)}</div>
    <div class="fhp"><div class="fhpfill" style="width:${clamp(enemy.hp / enemy.maxhp * 100, 0, 100)}%"></div>
      <span>❤️ ${Math.max(enemy.hp, 0)} / ${enemy.maxhp}</span></div>
    ${badgesHTML(enemy)}
  </div>`;
}
function renderCombat() {
  if (!combat) return;
  renderTopbar();
  const handCards = combat.hand.map((inst, i) => {
    const v = cardValues(inst);
    const afford = v.cost <= combat.energy && !combat.busy;
    const tilt = (i - (combat.hand.length - 1) / 2) * 4;
    const lift = Math.abs(i - (combat.hand.length - 1) / 2) * 7;
    return cardHTML(inst, {
      key: i + 1,
      classes: `${afford ? 'playable' : 'unaffordable'} ${combat.selected === i ? 'selected' : ''}`,
      attrs: `style="transform:rotate(${tilt}deg) translateY(${lift}px)"
              ${afford ? `onclick="playCard(${i})"` : ''}`,
    });
  }).join('');
  $('#screen').innerHTML = `
  <div id="combat-screen">
    <div id="floor-banner">${combat.nodeType === 'boss' ? '👑 THE LAST FLAME 👑'
      : combat.nodeType === 'elite' ? '💀 ELITE GUARDIAN 💀' : '⚔️ FLOOR ' + (run.pos.row + 1) + ' ⚔️'}
      &nbsp;·&nbsp; TURN ${combat.turn}</div>
    <div id="combat-log">${combat.log.map((l) => `<div>${esc(l)}</div>`).join('')}</div>
    <div id="arena">
      <div class="fighter" id="fighter-hero" style="left:150px">
        <div style="height:38px"></div>
        <div class="art">${ART.hero()}</div>
        <div class="fname">You, the Lantern-Bearer</div>
        <div class="fhp"><div class="fhpfill" style="width:${clamp(run.hp / run.maxhp * 100, 0, 100)}%"></div>
          <span>❤️ ${run.hp} / ${run.maxhp}</span></div>
        ${badgesHTML(combat, true)}
      </div>
      ${combat.enemies.map((e, i) => fighterHTML(e, i, combat.enemies.length)).join('')}
    </div>
    <div id="hint-line">${combat.selected !== null ? '🎯 Choose a target…' :
      combat.busy ? 'The guardians act…' : 'Click a card to play it — watch the enemy Intent!'}</div>
    <div id="hand-zone">
      <div id="energy-orb"><div><div class="enum">${combat.energy}/${combat.maxEnergy}</div>
        <div class="elabel">⚡ ENERGY</div></div></div>
      <div id="potions">${run.potions.map((id, i) => id
        ? `<button class="potion full" title="${POTIONS[id].name} — ${POTIONS[id].text}" onclick="usePotion(${i})">${POTIONS[id].icon}</button>`
        : '<span class="potion" style="opacity:.35">·</span>').join('')}</div>
      <div class="pile" id="draw-pile"><div class="pnum">${combat.draw.length}</div><div class="plabel">🂠 Draw<br>pile</div></div>
      <div id="hand">${handCards || '<div style="color:#f0c491;font-size:19px;padding-bottom:90px">Hand empty — end your turn.</div>'}</div>
      <div class="pile" id="discard-pile"><div class="pnum">${combat.discard.length}</div><div class="plabel">🗑️ Discard<br>pile</div></div>
      <button id="end-turn" onclick="endTurn()" ${combat.busy ? 'disabled style="opacity:.45"' : ''}>End Turn ⏭️</button>
    </div>
  </div>`;
}
function fighterEl(who) {
  if (who === 'hero') return $('#fighter-hero');
  const idx = combat ? combat.enemies.indexOf(who) : -1;
  return idx >= 0 ? document.getElementById('fighter-' + idx) : null;
}
function floatNumber(who, text, cls) {
  const el = fighterEl(who);
  if (!el) return;
  const n = document.createElement('div');
  n.className = 'floatnum ' + (cls || '');
  n.textContent = text;
  n.style.left = (el.offsetLeft + 92 + Math.random() * 40) + 'px';
  n.style.top = (el.offsetTop + 66) + 'px';
  $('#combat-screen') && $('#combat-screen').appendChild(n);
  setTimeout(() => n.remove(), 1100);
}
function markHit(who) {
  const el = fighterEl(who);
  if (el) { el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); }
}

/* ---------- reward / rest / shop / event ---------- */
function renderReward() {
  const r = rewardState;
  $('#screen').innerHTML = `
  <div class="choice-screen">
    <h2>🏆 Victory!</h2>
    <p class="sub">The guardians crumble. You claim <b style="color:#ffd98a">🪙 ${r.gold} gold</b>.
      ${r.relicNote ? '<br>' + esc(r.relicNote) : ''}${r.potionNote ? '<br>' + esc(r.potionNote) : ''}
      <br>Draft <b>one card</b> into your deck (${run.deck.length} cards) — or skip to keep it lean.</p>
    <div class="choice-row">${r.choices.map((c, i) =>
      cardHTML(c, { classes: 'playable', attrs: `onclick="takeReward(${i})"` })).join('')}</div>
    <button class="ghostbtn" style="margin-top:30px" onclick="takeReward(-1)">Skip — keep my deck lean</button>
  </div>`;
}
function takeReward(i) {
  if (i >= 0) {
    run.deck.push(rewardState.choices[i]);
    toast(CARDS[rewardState.choices[i].id].name + ' added to your deck.');
    sfx.coin();
  }
  rewardState = null;
  finishRoom();
}
function renderRest() {
  const healAmt = Math.round(run.maxhp * 0.3);
  $('#screen').innerHTML = `
  <div class="choice-screen">
    <h2>🔥 Rest Site</h2>
    <p class="sub">A brazier still burns in the lee of the tower wall. For a moment,
      the climb can wait. ❤️ ${run.hp}/${run.maxhp}</p>
    <div class="choice-row">
      <button class="option-card panel" onclick="restHeal()">
        <div class="oicon">🛏️</div><h3>Rest</h3>
        <p>Heal <b>${healAmt} HP</b> (30% of max) beside the warm coals.</p></button>
      <button class="option-card panel" onclick="restUpgrade()">
        <div class="oicon">⚒️</div><h3>Sharpen</h3>
        <p>Upgrade a card in your deck — stronger numbers, forever.</p></button>
    </div>
    <button class="ghostbtn" style="margin-top:28px" onclick="finishRoom()">Leave without resting</button>
  </div>`;
}
function restHeal() {
  const healed = healPlayer(Math.round(run.maxhp * 0.3));
  toast(`You rest and heal ${healed} HP.`);
  sfx.coin();
  finishRoom();
}
function restUpgrade() {
  pickCardFromDeck('⚒️ Choose a card to upgrade', (idx) => {
    run.deck[idx].up = true;
    toast(CARDS[run.deck[idx].id].name + ' upgraded!');
    sfx.win();
    finishRoom();
  }, (inst) => !inst.up);
}
function makeShop() {
  const price = (id) => ({ common: rand(42, 58), uncommon: rand(68, 92), rare: rand(130, 165) })[CARDS[id].rarity];
  const cards = [randomCardId(0.05), randomCardId(0.05), randomCardId(0.15), randomCardId(0.25)]
    .map((id) => ({ id, price: price(id), sold: false }));
  const relicId = randomRelic();
  return { cards, relic: relicId ? { id: relicId, price: 150, sold: false } : null,
           potion: { id: pick(Object.keys(POTIONS)), price: 42, sold: false }, removePrice: 75, removed: false };
}
function renderShop() {
  const s = shopState;
  $('#screen').innerHTML = `
  <div class="choice-screen" style="padding-top:22px">
    <h2>🛒 The Ember Merchant</h2>
    <p class="sub" style="margin-bottom:16px">"Cards, relics, potions — everything a climber needs.
      You carry <b style="color:#ffd98a">🪙 ${run.gold} gold</b>."</p>
    <div class="choice-row" style="gap:20px">
      ${s.cards.map((item, i) => `<div class="shop-item">
          ${cardHTML({ id: item.id, up: false }, { classes: item.sold ? 'unaffordable' : 'playable',
            attrs: item.sold ? '' : `onclick="buyCard(${i})"` })}
          <div class="price">${item.sold ? 'SOLD' : '🪙 ' + item.price}</div></div>`).join('')}
      <div style="display:flex;flex-direction:column;gap:14px;width:248px">
        ${s.relic ? `<button class="option-card panel" style="width:248px;padding:16px"
            onclick="buyRelic()" ${s.relic.sold || run.gold < s.relic.price ? 'disabled' : ''}>
            <div class="oicon" style="font-size:38px">${RELICS[s.relic.id].icon}</div>
            <h3 style="font-size:20px">${RELICS[s.relic.id].name}</h3>
            <p>${RELICS[s.relic.id].text}</p>
            <div class="price">${s.relic.sold ? 'SOLD' : '🪙 ' + s.relic.price}</div></button>` : ''}
        <button class="option-card panel" style="width:248px;padding:16px"
            onclick="buyPotion()" ${s.potion.sold || run.gold < s.potion.price ? 'disabled' : ''}>
          <div class="oicon" style="font-size:38px">${POTIONS[s.potion.id].icon}</div>
          <h3 style="font-size:20px">${POTIONS[s.potion.id].name}</h3>
          <p>${POTIONS[s.potion.id].text}</p>
          <div class="price">${s.potion.sold ? 'SOLD' : '🪙 ' + s.potion.price}</div></button>
        <button class="option-card panel" style="width:248px;padding:16px"
            onclick="buyRemove()" ${s.removed || run.gold < s.removePrice ? 'disabled' : ''}>
          <div class="oicon" style="font-size:38px">✂️</div>
          <h3 style="font-size:20px">Card Removal</h3>
          <p>Remove one card from your deck for good.</p>
          <div class="price">${s.removed ? 'DONE' : '🪙 ' + s.removePrice}</div></button>
      </div>
    </div>
    <button class="bigbtn" style="margin-top:20px;padding:12px 38px;font-size:20px" onclick="finishRoom()">Leave the shop ⬆️</button>
  </div>`;
}
function buyCard(i) {
  const item = shopState.cards[i];
  if (item.sold || run.gold < item.price) { toast('Not enough gold.'); return; }
  run.gold -= item.price; item.sold = true;
  run.deck.push({ id: item.id, up: false });
  sfx.coin(); toast(CARDS[item.id].name + ' added to your deck.');
  showScreen('shop');
}
function buyRelic() {
  const item = shopState.relic;
  if (!item || item.sold || run.gold < item.price) return;
  run.gold -= item.price; item.sold = true;
  toast(addRelic(item.id)); sfx.win();
  showScreen('shop');
}
function buyPotion() {
  const item = shopState.potion;
  const slot = run.potions.indexOf(null);
  if (item.sold || run.gold < item.price) return;
  if (slot < 0) { toast('Your potion belt is full!'); return; }
  run.gold -= item.price; item.sold = true;
  run.potions[slot] = item.id;
  sfx.coin(); toast(POTIONS[item.id].name + ' tucked into your belt.');
  showScreen('shop');
}
function buyRemove() {
  if (shopState.removed || run.gold < shopState.removePrice) return;
  pickCardFromDeck('✂️ Choose a card to remove forever', (idx) => {
    const removed = run.deck.splice(idx, 1)[0];
    run.gold -= shopState.removePrice;
    shopState.removed = true;
    toast(CARDS[removed.id].name + ' removed from your deck.');
    sfx.coin();
    showScreen('shop');
  });
}
function renderEvent() {
  const { event, result } = eventState;
  if (result !== null) {
    $('#screen').innerHTML = `
    <div class="choice-screen">
      <div style="font-size:84px">${event.icon}</div>
      <h2>${event.title}</h2>
      <p class="sub" style="font-size:22px">${esc(result)}</p>
      <button class="bigbtn" onclick="finishRoom()">Climb on ⬆️</button>
    </div>`;
    return;
  }
  $('#screen').innerHTML = `
  <div class="choice-screen">
    <div style="font-size:72px">${event.icon}</div>
    <h2>${event.title}</h2>
    <p class="sub">${event.body}</p>
    <div class="choice-row">${event.options.map((o, i) => `
      <button class="option-card panel" onclick="chooseEvent(${i})"
        ${o.cost && run.gold < o.cost ? 'disabled' : ''}>
        <h3>${o.label}</h3><p>${o.detail}</p>
        ${o.cost ? `<div class="price">🪙 ${o.cost}</div>` : ''}</button>`).join('')}
    </div>
  </div>`;
}
function chooseEvent(i) {
  const opt = eventState.event.options[i];
  if (opt.cost) run.gold -= opt.cost;
  const done = (msg) => { eventState.result = msg; showScreen('event'); };
  switch (opt.effect) {
    case 'relic': { const id = randomRelic(); done(id ? 'The shrine accepts. ' + addRelic(id) : 'The shrine returns your gold, doubled.'); if (!id) gainGold(80); break; }
    case 'upgrade': {
      run.hp = Math.max(1, run.hp - 8);
      const candidates = run.deck.filter((c) => !c.up);
      if (candidates.length) { const c = pick(candidates); c.up = true; done(`It burns — and your ${CARDS[c.id].name} is reforged stronger. (-8 HP)`); }
      else done('It burns, but your deck is already perfect. (-8 HP)');
      break; }
    case 'upgradeChoose':
      pickCardFromDeck('⚒️ Choose a card to reforge', (idx) => {
        run.deck[idx].up = true;
        done(`The last coal flares. Your ${CARDS[run.deck[idx].id].name} is upgraded!`);
      }, (inst) => !inst.up);
      break;
    case 'removeGold':
      pickCardFromDeck('♻️ Choose a card to melt down', (idx) => {
        const removed = run.deck.splice(idx, 1)[0];
        gainGold(50);
        done(`Your ${CARDS[removed.id].name} melts into 50 gold.`);
      });
      break;
    case 'heal': done(`You rest by the coal and heal ${healPlayer(14)} HP.`); break;
    case 'healSmall': done(`You leave the ashes be, breathing easier. (+${healPlayer(8)} HP)`); break;
    case 'gamble':
      if (rng() < 0.5) { gainGold(90); sfx.coin(); done('The bone-white card shows a flame. You win 90 gold!'); }
      else done('The card shows only ash. The gambler bows and pockets your wager.');
      break;
    case 'rareCard': {
      run.hp = Math.max(1, run.hp - 6);
      const id = pick(REWARD_POOL.filter((c) => CARDS[c].rarity === 'rare'));
      run.deck.push({ id, up: false });
      done(`You draw ${CARDS[id].name}! It joins your deck. (-6 HP)`);
      break; }
    case 'twoCards': {
      const pool = REWARD_POOL.filter((c) => CARDS[c].rarity === 'uncommon');
      const a = pick(pool), b = pick(pool);
      run.deck.push({ id: a, up: false }, { id: b, up: false });
      done(`You study the wardens' manuals: ${CARDS[a].name} and ${CARDS[b].name} join your deck.`);
      break; }
    case 'relicHurt': {
      run.hp = Math.max(1, run.hp - 10);
      const id = randomRelic();
      done(id ? 'A trap singes you, but the key is yours. ' + addRelic(id) + ' (-10 HP)' : 'A trap singes you, and the cabinet is empty. (-10 HP)');
      break; }
    default: done('You walk on. The tower keeps its secrets — this time.');
  }
  renderTopbar();
}

/* ---------- end screens & overlays ---------- */
function renderEnd(won) {
  const floorReached = run.pos ? run.pos.row + 1 : 1;
  $('#screen').innerHTML = `
  <div class="choice-screen" id="end-screen">
    <div class="end-art" style="left:56px">${ART.hero()}</div>
    <div class="end-art" style="right:56px;${won ? 'opacity:.45;filter:grayscale(.6)' : ''}">${ART.boss()}</div>
    <div class="trophy">${won ? '🏆' : '🪦'}</div>
    <h2>${won ? 'THE LAST FLAME IS DOUSED!' : 'THE TOWER KEEPS YOUR DECK'}</h2>
    <p class="sub">${won
      ? 'Ashkar bows his horned head as the ember-tower cools for the first time in a century. ' +
        'Dawn breaks over a tower that no longer burns — and your deck becomes legend.'
      : `Your lantern gutters out on floor ${floorReached}. Somewhere above, the Last Flame ` +
        'burns on, waiting for the next climber. Shuffle up and climb again.'}</p>
    <div class="run-stats">
      <span><b>${floorReached}/${FLOORS + 1}</b>floor reached</span>
      <span><b>${run.kills}</b>foes felled</span>
      <span><b>${run.deck.length}</b>cards drafted</span>
      <span><b>${run.relics.length}</b>relics claimed</span>
      <span><b>${run.cardsPlayed}</b>cards played</span>
    </div>
    <div style="display:flex;gap:18px">
      <button class="bigbtn" onclick="startRun()">🔥 Climb Again</button>
      <button class="ghostbtn" onclick="showScreen('title')">Title screen</button>
    </div>
  </div>`;
}
function showOverlay(html) {
  const o = $('#overlay');
  o.innerHTML = html;
  o.classList.remove('hidden');
}
function hideOverlay() { $('#overlay').classList.add('hidden'); pickState = null; }
function showDeck() {
  const sorted = [...run.deck].sort((a, b) => CARDS[a.id].name.localeCompare(CARDS[b.id].name));
  showOverlay(`<div class="panel">
    <h2>🂠 Your Deck — ${run.deck.length} cards</h2>
    <p class="sub">Drafted card by card on the climb. Upgraded cards carry a +.</p>
    <div class="deck-grid">${sorted.map((c) => cardHTML(c)).join('')}</div>
    <button class="bigbtn" style="padding:11px 36px;font-size:19px" onclick="hideOverlay()">Close (Esc)</button>
  </div>`);
}
function pickCardFromDeck(title, onPick, filter) {
  pickState = { onPick };
  const items = run.deck.map((inst, idx) => ({ inst, idx }))
    .filter(({ inst }) => !filter || filter(inst));
  showOverlay(`<div class="panel">
    <h2>${title}</h2>
    <p class="sub">Click a card. This choice is permanent for the run.</p>
    <div class="deck-grid">${items.length
      ? items.map(({ inst, idx }) => cardHTML(inst, { classes: 'pickable', attrs: `onclick="deckPicked(${idx})"` })).join('')
      : '<p style="font-size:19px;color:#f0c491">No eligible cards.</p>'}</div>
    <button class="ghostbtn" onclick="hideOverlay()">Cancel</button>
  </div>`);
}
function deckPicked(idx) {
  const cb = pickState && pickState.onPick;
  hideOverlay();
  if (cb) cb(idx);
}
function showHelp() {
  showOverlay(`<div class="panel" style="width:820px;text-align:left">
    <h2 style="text-align:center">🔥 How to play Emberfall Deck</h2>
    <div style="font-size:17.5px;line-height:1.65;color:#e8caa0;padding:10px 26px">
      <p><b style="color:#ffd98a">Goal.</b> Climb 13 floors of the burning tower and defeat
      Ashkar, Keeper of the Last Flame. If your HP reaches 0, the run ends.</p>
      <p><b style="color:#ffd98a">Combat.</b> Each turn you draw 5 cards and gain 3 ⚡ Energy.
      Click a card to play it (attacks may ask for a target). Block absorbs damage and fades
      next turn. <b>Burn</b> ticks every turn, <b>Weak</b> cuts attack damage by 25%,
      <b>Vulnerable</b> adds 50% damage taken, <b>Strength</b> adds to every hit.</p>
      <p><b style="color:#ffd98a">Intents.</b> The banner over each enemy shows exactly what it
      will do next — block the big hits, race the buffs.</p>
      <p><b style="color:#ffd98a">Deckbuilding.</b> Win fights to draft 1 of 3 cards. Rest sites
      heal or upgrade, shops sell cards/relics/potions and remove cards, elites guard relics,
      and ❓ rooms are gambles. A lean, upgraded deck beats a bloated one.</p>
      <p><b style="color:#ffd98a">Keys.</b> 1–9 play cards · E end turn · D deck · Esc cancel.</p>
    </div>
    <div style="text-align:center"><button class="bigbtn" style="padding:11px 36px;font-size:19px"
      onclick="hideOverlay()">Back to the climb</button></div>
  </div>`);
}

/* ============================== input & boot ============================== */
document.addEventListener('keydown', (e) => {
  if (!$('#overlay').classList.contains('hidden')) {
    if (e.key === 'Escape') hideOverlay();
    return;
  }
  if (e.key === 'd' || e.key === 'D') { showDeck(); return; }
  if (screenName !== 'combat' || !combat) return;
  if (e.key >= '1' && e.key <= '9') playCard(Number(e.key) - 1);
  else if (e.key === 'e' || e.key === 'E' || e.key === ' ') { e.preventDefault(); endTurn(); }
  else if (e.key === 'Escape' && combat.selected !== null) { combat.selected = null; renderCombat(); }
});
function fitStage() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 800);
  $('#stage').style.transform = `scale(${scale})`;
}
window.addEventListener('resize', fitStage);
function makeEmbers() {
  const box = $('#embers');
  const emberRng = mulberry32(42);
  for (let i = 0; i < 42; i++) {
    const s = document.createElement('span');
    s.className = 'ember';
    const size = 3 + emberRng() * 7;
    s.style.width = s.style.height = size + 'px';
    s.style.left = (emberRng() * 100) + '%';
    s.style.setProperty('--drift', ((emberRng() - 0.5) * 190) + 'px');
    s.style.animationDuration = (6 + emberRng() * 8) + 's';
    s.style.animationDelay = (-emberRng() * 12) + 's';
    box.appendChild(s);
  }
}

/* ---------- deterministic screenshot scenes (?shot=…&seed=…) ---------- */
function setupShot(shot, seed) {
  newRun(seed);
  if (shot === 'start') { showScreen('title'); return; }
  // a mid-run climber for the action shots
  run.hp = 64; run.gold = 143; run.kills = 7; run.cardsPlayed = 46; run.roomsCleared = 5;
  run.relics = ['brasskey', 'stoneidol', 'phoenixfeather'];
  run.potions = ['flask', 'tonic'];
  run.deck.push({ id: 'inferno', up: false }, { id: 'aegis', up: true },
    { id: 'execution', up: false }, { id: 'foresight', up: false }, { id: 'dragonsbreath', up: false });
  if (shot === 'map') {
    [1, 1, 2, 1, 1].forEach((col, row) => { run.map[row][Math.min(col, run.map[row].length - 1)].done = true; });
    run.pos = { row: 4, col: 1 };
    run.map[4][1].done = true;
    showScreen('map');
    return;
  }
  if (shot === 'end') {
    run.pos = { row: FLOORS, col: 0 };
    run.kills = 19; run.cardsPlayed = 128; run.relics.push('emberheart', 'warbanner');
    showScreen('victory');
    return;
  }
  if (shot === 'reward') {
    run.pos = { row: 5, col: 1 };
    rewardState = { gold: 47, relicNote: 'Relic claimed: Ember Heart — +1 Energy every turn.',
      potionNote: 'Found a Fire Flask 🧪',
      choices: [{ id: 'cataclysm', up: false }, { id: 'wardance', up: false }, { id: 'phoenix', up: false }] };
    showScreen('reward');
    return;
  }
  // default: 'play' — a tense mid-fight against two guardians
  run.pos = { row: 5, col: 1 };
  const knight = makeEnemy(ENEMIES.knight, 1);
  knight.hp = 41; knight.burn = 3; knight.vuln = 2; knight.intent = ENEMIES.knight.moves[0];
  const acolyte = makeEnemy(ENEMIES.acolyte, 1);
  acolyte.hp = 22; acolyte.block = 8; acolyte.intent = ENEMIES.acolyte.moves[2];
  combat = {
    nodeType: 'battle', enemies: [knight, acolyte], turn: 3, busy: false, selected: null,
    draw: run.deck.slice(0, 9), discard: run.deck.slice(9, 13), exhausted: [],
    hand: [{ id: 'dragonsbreath', up: false }, { id: 'aegis', up: true },
           { id: 'inferno', up: false }, { id: 'guard', up: true }, { id: 'cinderjab', up: false }],
    energy: 3, maxEnergy: 3, block: 11, str: 2, weak: 0, vuln: 0, burn: 0, firstAttackUsed: true,
    log: ['Brazier Knight telegraphs a heavy blow!', 'Flame Acolyte braces behind 8 Block.',
          'Your Kindle sets the Knight ablaze (Burn 3).'],
  };
  showScreen('combat');
}
(function boot() {
  fitStage();
  makeEmbers();
  const params = new URLSearchParams(location.search);
  const seed = Number(params.get('seed')) || 1;
  const shot = params.get('shot');
  if (shot) setupShot(shot, seed);
  else { newRun(seed); showScreen('title'); }
})();
