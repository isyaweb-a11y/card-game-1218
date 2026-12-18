// engine.js — the rules of the duel: seasons, power, chains and damage.
// Pure state transitions, no drawing and no timers; main.js paces the show.

import { SUITS, SUIT_KEYS, buildDeck, makeRng, shuffle } from './deck.js';

export const GRANARY_MAX = 24;
export const HAND_SIZE = 5;
export const HAND_MAX = 7;
export const SEED_CAP = 7;

export function newDuel(seed, difficulty = 'normal') {
  const rng = makeRng(seed);
  const deck = shuffle(buildDeck(), rng);
  const side = (name, title, maxHp) => ({
    name, title, hp: maxHp, maxHp, hand: [], seeds: 3,
    lastSuit: null, chain: 0, played: null, passed: false,
  });
  const state = {
    rng, deck, discard: [], round: 1, season: null, leader: 'player',
    // Mbah Wiryo answers half the clashes with your card already down,
    // so his granary starts a little smaller: 20 against your 24.
    player: side('LARAS', 'you, the young farmer', GRANARY_MAX),
    foe: side('MBAH WIRYO', 'the old farmer', 20),
    difficulty, phase: 'title', log: [], stats: { biggestHit: 0, bestChain: 0, clashesWon: 0 },
    winner: null,
  };
  for (let i = 0; i < HAND_SIZE; i++) {
    state.player.hand.push(state.deck.pop());
    state.foe.hand.push(state.deck.pop());
  }
  state.season = SUIT_KEYS[Math.floor(rng() * 4)];
  return state;
}

export const other = (who) => (who === 'player' ? 'foe' : 'player');

// What a card is worth this round, and why: printed value, the season
// smiling (+3) or frowning (-2), and the harvest chain (+2 for playing
// the same season as your last card).
export function powerOf(state, who, card) {
  const me = state[who];
  const season = card.suit === state.season ? 3
    : card.suit === SUITS[state.season].opposite ? -2 : 0;
  const chain = me.lastSuit === card.suit ? 2 : 0;
  return { total: Math.max(0, card.value + season + chain), season, chain };
}

export function affordable(state, who, card) {
  return card.cost <= state[who].seeds;
}

function drawCards(state, who, count) {
  const me = state[who];
  for (let i = 0; i < count && me.hand.length < HAND_MAX; i++) {
    if (state.deck.length === 0) {
      state.deck = shuffle(state.discard, state.rng);
      state.discard = [];
    }
    if (state.deck.length) me.hand.push(state.deck.pop());
  }
}

// Put a card (or a pass, card === null) on the mat. Returns the events the
// trick fired, so main.js can announce them.
export function playCard(state, who, card) {
  const me = state[who];
  const foe = state[other(who)];
  const events = [];
  me.passed = card === null;
  me.played = card;
  if (!card) {
    me.seeds = Math.min(SEED_CAP, me.seeds + 2);
    me.chain = 0;
    events.push(`${me.name} passes and pockets 2 seeds`);
    return events;
  }
  me.hand = me.hand.filter((c) => c.id !== card.id);
  me.seeds -= card.cost;
  me.chain = me.lastSuit === card.suit ? me.chain + 1 : 1;
  if (who === 'player') state.stats.bestChain = Math.max(state.stats.bestChain, me.chain);
  if (card.special === 'golden-rain') {
    me.hp = Math.min(me.maxHp, me.hp + 5);
    events.push(`${me.name}'s golden rain heals the granary +5`);
  } else if (card.special === 'fertilizer') {
    drawCards(state, who, 2);
    events.push(`${me.name} spreads magic fertilizer and draws 2`);
  } else if (card.special === 'pests' && foe.hand.length) {
    const best = foe.hand.reduce((a, b) => (b.value > a.value ? b : a));
    foe.hand = foe.hand.filter((c) => c.id !== best.id);
    state.discard.push(best);
    events.push(`Pests eat ${foe.name}'s ${best.name} ${best.value}`);
  } else if (card.special === 'scarecrow') {
    events.push(`${me.name}'s scarecrow scares the crows — foe power halved`);
  }
  return events;
}

// Both cards are down: compare power, the loser takes the difference as
// damage to their granary. Passing into a card still stings a little.
export function resolveClash(state) {
  const p = state.player, f = state.foe;
  let pPow = p.played ? powerOf(state, 'player', p.played).total : 0;
  let fPow = f.played ? powerOf(state, 'foe', f.played).total : 0;
  if (p.played?.special === 'scarecrow') fPow = Math.floor(fPow / 2);
  if (f.played?.special === 'scarecrow') pPow = Math.floor(pPow / 2);
  const result = { pPow, fPow, damage: 0, loser: null, headline: '' };
  if (pPow === fPow) {
    result.headline = p.played || f.played ? 'Dead even — the village gasps!' : 'Both farmers rest. The fields breathe.';
    if (!p.played && !f.played) { p.hp = Math.min(p.maxHp, p.hp + 1); f.hp = Math.min(f.maxHp, f.hp + 1); }
  } else {
    const winner = pPow > fPow ? 'player' : 'foe';
    const loser = other(winner);
    const raw = Math.abs(pPow - fPow);
    // A pass softens the blow: you kept your head down.
    result.damage = state[loser].passed ? Math.ceil(raw / 3) : Math.min(9, raw);
    result.loser = loser;
    state[loser].hp = Math.max(0, state[loser].hp - result.damage);
    result.headline = winner === 'player'
      ? `Your ${p.played.name} wins the clash!`
      : `${f.played.name} takes the round for Mbah Wiryo`;
    if (winner === 'player') {
      state.stats.clashesWon++;
      state.stats.biggestHit = Math.max(state.stats.biggestHit, result.damage);
    }
  }
  return result;
}

// Sweep the mat, deal fresh seeds, turn the season, swap who leads.
export function nextRound(state) {
  for (const who of ['player', 'foe']) {
    const me = state[who];
    if (me.played) {
      state.discard.push(me.played);
      me.lastSuit = me.played.suit;
    } else {
      me.lastSuit = null;
    }
    me.played = null;
    me.passed = false;
    me.seeds = Math.min(SEED_CAP, me.seeds + 3);
    drawCards(state, who, 1);
  }
  state.round++;
  state.leader = other(state.leader);
  let season = SUIT_KEYS[Math.floor(state.rng() * 4)];
  if (season === state.season) season = SUITS[season].opposite;
  state.season = season;
}

export function checkWinner(state) {
  if (state.foe.hp <= 0 && state.player.hp > 0) state.winner = 'player';
  else if (state.player.hp <= 0) state.winner = 'foe';
  return state.winner;
}
