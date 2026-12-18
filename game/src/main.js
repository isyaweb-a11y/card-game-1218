// main.js — boots Panen Raya and paces the duel: who leads, when Mbah
// Wiryo answers, how the clash lands, and when the season turns.
// Rules live in engine.js, his choices in ai.js, drawing in render.js.

import { SUITS, buildDeck } from './deck.js';
import { checkWinner, newDuel, nextRound, playCard, powerOf, resolveClash } from './engine.js';
import { chooseFoeCard } from './ai.js';
import { drawEnd, drawTable, drawTitle } from './render.js';
import { attachInput } from './input.js';
import { isMuted, sound, toggleMute } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const seedParam = Number(params.get('seed'));
let seed = Number.isFinite(seedParam) && seedParam > 0 ? seedParam : Math.floor(Math.random() * 1e9);
let difficulty = 'normal';
let duelId = 0;

let state = newDuel(seed, difficulty);
const ui = {
  phase: 'title', selected: -1, hover: -1, hoverButton: null, geo: null,
  headline: 'The village gathers. First to empty a granary wins!',
  anim: { player: 1, foe: 1 }, floaters: [], particles: [], shake: 0, hurt: null,
};

function say(text) {
  ui.headline = text;
  status.textContent = text;
}

function later(ms, fn) {
  const id = duelId;
  setTimeout(() => { if (id === duelId) fn(); }, ms);
}

function burst(x, y, colors, count = 26, shape = 'grain') {
  for (let i = 0; i < count; i++) {
    ui.particles.push({
      x, y, shape,
      vx: (Math.random() - 0.5) * 260, vy: -Math.random() * 240 - 40,
      rot: Math.random() * Math.PI, spin: (Math.random() - 0.5) * 9,
      life: 1.1 + Math.random() * 0.7,
      color: colors[i % colors.length],
    });
  }
}

function floater(x, y, text, color) {
  ui.floaters.push({ x, y, text, color, t: 0 });
}

function seasonHeadline() {
  const suit = SUITS[state.season];
  say(`Round ${state.round}: season of ${suit.label} — ${suit.label} +3, ${SUITS[suit.opposite].label} −2. `
    + (state.leader === 'player' ? 'You lead.' : 'Mbah Wiryo leads.'));
}

function startDuel() {
  duelId++;
  state = newDuel(seed, difficulty);
  ui.selected = -1;
  ui.anim = { player: 1, foe: 1 };
  ui.floaters = [];
  ui.hurt = null;
  ui.phase = 'pick';
  sound.season();
  seasonHeadline();
  if (state.leader === 'foe') foeTurn(null);
}

function foeTurn(targetPower) {
  ui.phase = 'foe';
  later(750, () => {
    const card = chooseFoeCard(state, targetPower);
    const events = playCard(state, 'foe', card);
    ui.anim.foe = 0;
    if (card) sound.foePlay(card.value); else sound.pick();
    if (events.length) say(events[events.length - 1]);
    if (card?.special === 'golden-rain') sound.heal();
    later(620, () => {
      if (state.leader === 'foe') {
        ui.phase = 'pick';
        say(card
          ? `Mbah Wiryo leads with ${card.name} ${card.value} — power ${powerOf(state, 'foe', card).total}. Answer him!`
          : 'Mbah Wiryo passes and pockets seeds. Your move!');
      } else {
        settleClash();
      }
    });
  });
}

function playerPlay(card) {
  if (ui.phase !== 'pick') return;
  const events = playCard(state, 'player', card);
  ui.selected = -1;
  ui.anim.player = 0;
  if (card) sound.play(card.value); else sound.pick();
  if (card?.special === 'golden-rain') { sound.heal(); burst(640, 220, ['#ffd94d', '#3fa7e0'], 30); }
  if (events.length) say(events[events.length - 1]);
  ui.phase = 'foe';
  if (state.leader === 'player') {
    let target = card ? powerOf(state, 'player', card).total : 0;
    if (card?.special === 'scarecrow') target = Math.ceil(target / 2);
    foeTurn(target);
  } else {
    later(650, settleClash);
  }
}

function settleClash() {
  ui.phase = 'clash';
  const result = resolveClash(state);
  sound.clash(result.damage >= 5);
  say(result.headline + (result.damage ? ` Granary −${result.damage}!` : ''));
  if (result.loser) {
    ui.hurt = result.loser;
    const x = 130;
    const y = result.loser === 'player' ? 420 : 84;
    floater(x, y, `−${result.damage}`, '#ff6b57');
    burst(result.loser === 'player' ? 776 : 504, 220, ['#f2c14e', '#b03a2e', '#fff3c4'], 22);
    if (result.damage >= 5) ui.shake = 1;
  }
  later(2000, () => {
    ui.hurt = null;
    if (checkWinner(state)) {
      ui.phase = 'end';
      if (state.winner === 'player') {
        sound.win();
        burst(640, 150, ['#ffd94d', '#8bc34a', '#3fa7e0', '#f2a71b'], 90, 'grain');
        burst(300, 200, ['#ffd94d', '#fff3c4'], 40, 'paper');
        burst(980, 200, ['#ffd94d', '#fff3c4'], 40, 'paper');
        say('Panen Raya! You emptied Mbah Wiryo\'s granary.');
      } else {
        sound.lose();
        say('Your granary is empty. Mbah Wiryo bows, kindly.');
      }
      return;
    }
    nextRound(state);
    ui.anim = { player: 1, foe: 1 };
    sound.season();
    seasonHeadline();
    ui.phase = 'pick';
    if (state.leader === 'foe') foeTurn(null);
  });
}

const actions = {
  unlockAudio: () => sound.unlock(),
  pick(index) {
    if (ui.phase !== 'pick' || index < 0 || index >= state.player.hand.length) return;
    ui.selected = index;
    sound.pick();
    const card = state.player.hand[index];
    const power = powerOf(state, 'player', card);
    say(`${card.name} ${card.value} ${SUITS[card.suit].label} — power ${power.total}, costs ${card.cost} seed${card.cost === 1 ? '' : 's'}`
      + (card.special ? `. ${card.text}.` : '. Press Enter to play.'));
  },
  moveSelection(step) {
    if (ui.phase !== 'pick' || !state.player.hand.length) return;
    const next = (ui.selected + step + state.player.hand.length) % state.player.hand.length;
    actions.pick(next);
  },
  playSelected() {
    if (ui.phase !== 'pick' || ui.selected < 0) return;
    const card = state.player.hand[ui.selected];
    if (card.cost > state.player.seeds) {
      say(`Not enough seeds for ${card.name} — it costs ${card.cost}, you hold ${state.player.seeds}. Pass to pocket more.`);
      return;
    }
    playerPlay(card);
  },
  primary() {
    if (ui.phase === 'title') { seed = Math.floor(Math.random() * 1e9); startDuel(); }
    else if (ui.phase === 'end') { seed = Math.floor(Math.random() * 1e9); startDuel(); }
    else actions.playSelected();
  },
  secondary() {
    if (ui.phase === 'title') {
      difficulty = difficulty === 'normal' ? 'hard' : difficulty === 'hard' ? 'easy' : 'normal';
      state.difficulty = difficulty;
      sound.pick();
    } else if (ui.phase === 'end') {
      duelId++;
      ui.phase = 'title';
      state = newDuel(seed, difficulty);
    } else if (ui.phase === 'pick') {
      playerPlay(null);
    }
  },
  restart() {
    if (ui.phase === 'end' || ui.phase === 'pick') {
      seed = Math.floor(Math.random() * 1e9);
      startDuel();
    }
  },
  toTitle() {
    duelId++;
    ui.phase = 'title';
    state = newDuel(seed, difficulty);
  },
  toggleMute() {
    say(toggleMute() ? 'Sound off.' : 'Sound on.');
    void isMuted;
  },
};
attachInput(canvas, ui, actions);

// Fit the 1280x480 stage into the window, keeping its shape.
function fitStage() {
  const scale = Math.min(innerWidth / 1280, innerHeight / 480);
  canvas.style.width = `${Math.floor(1280 * scale)}px`;
  canvas.style.height = `${Math.floor(480 * scale)}px`;
}
addEventListener('resize', fitStage);
fitStage();

// Screenshot scenes (?shot=title|table|win|loss&seed=n): real game states,
// arranged mid-duel so the season, chains, tricks and granaries all show.
function arrangeShot(kind) {
  const deck = buildDeck();
  const take = (suit, value) => deck.find((c) => c.suit === suit && c.value === value && !c.special);
  const trick = (name) => deck.find((c) => c.special === name);
  state = newDuel(seed, 'normal');
  state.round = 4;
  state.season = 'rain';
  state.leader = 'player';
  state.player.hp = 17;
  state.foe.hp = 13;
  state.player.seeds = 5;
  state.foe.seeds = 4;
  state.player.chain = 2;
  state.player.lastSuit = 'rain';
  state.foe.chain = 1;
  state.foe.lastSuit = 'earth';
  state.player.hand = [take('rain', 5), trick('golden-rain'), take('wind', 8), take('earth', 6), take('sun', 3)];
  state.foe.hand = [take('earth', 9), take('rain', 6), trick('pests'), take('wind', 4), take('sun', 7)];
  state.player.played = take('rain', 7);
  state.foe.played = take('sun', 8);
  state.deck = deck.filter((c) => ![...state.player.hand, ...state.foe.hand, state.player.played, state.foe.played].includes(c));
  state.discard = [take('wind', 2)];
  ui.anim = { player: 1, foe: 1 };
  ui.selected = 2;
  if (kind === 'table') {
    ui.phase = 'clash';
    say('Season of RAIN: your Guyur 7 +3 season +2 chain = 12 — his Surya 8 fades to 6!');
  } else if (kind === 'win' || kind === 'loss') {
    state.round = 9;
    state.stats = { biggestHit: 8, bestChain: 3, clashesWon: 6 };
    if (kind === 'win') { state.foe.hp = 0; state.player.hp = 9; state.winner = 'player'; }
    else { state.player.hp = 0; state.foe.hp = 7; state.winner = 'foe'; }
    ui.phase = 'end';
    if (kind === 'win') {
      burst(640, 130, ['#ffd94d', '#8bc34a', '#3fa7e0', '#f2a71b'], 70, 'grain');
      burst(330, 190, ['#ffd94d', '#fff3c4'], 34, 'paper');
      burst(950, 190, ['#ffd94d', '#fff3c4'], 34, 'paper');
    }
    say(kind === 'win' ? 'Panen Raya! You emptied Mbah Wiryo\'s granary.' : 'Your granary is empty.');
  } else {
    ui.phase = 'title';
  }
}
const shot = params.get('shot');
if (shot) arrangeShot(shot);

// Exposed for automated play-testing in a headless browser.
window.__panen = { get state() { return state; }, ui, actions, startDuel };

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  ui.anim.player = Math.min(1, ui.anim.player + dt / 0.45);
  ui.anim.foe = Math.min(1, ui.anim.foe + dt / 0.45);
  ui.shake = Math.max(0, ui.shake - dt * 2.2);
  for (const f of ui.floaters) f.t += dt;
  ui.floaters = ui.floaters.filter((f) => f.t < 1.4);
  for (const p of ui.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 520 * dt;
    p.rot += p.spin * dt;
    p.life -= dt;
  }
  ui.particles = ui.particles.filter((p) => p.life > 0 && p.y < 520);
  if (ui.phase === 'title') drawTitle(ctx, state, ui, now);
  else if (ui.phase === 'end') drawEnd(ctx, state, ui, now);
  else drawTable(ctx, state, ui, now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
