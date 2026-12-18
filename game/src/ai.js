// ai.js — Mbah Wiryo's brain. He reads the season, guards his tricks,
// keeps a chain alive when it is cheap, and knows when to duck a clash
// he cannot win instead of feeding it a good card.

import { affordable, powerOf } from './engine.js';

// Rough worth of a trick beyond its printed power, in power points.
function trickWorth(state, card) {
  if (card.special === 'golden-rain') return state.foe.hp <= 14 ? 5 : 2;
  if (card.special === 'scarecrow') return 3;
  if (card.special === 'fertilizer') return state.foe.hand.length <= 3 ? 3 : 1.5;
  if (card.special === 'pests') return 2.5;
  return 0;
}

function score(state, card, targetPower) {
  const power = powerOf(state, 'foe', card).total;
  let value = power + trickWorth(state, card) - card.cost * 0.7;
  if (targetPower !== null) {
    // Answering a card already on the mat: winning by a hair is the
    // sweet spot, overpaying for a blowout wastes next round's seeds.
    if (power > targetPower) value += 6 - Math.min(4, power - targetPower);
    else if (power === targetPower) value += 1;
    else value -= 3; // losing anyway: prefer to lose cheap
  }
  // A season-blessed card is precious; do not throw it into a lost clash.
  if (card.suit === state.season && targetPower !== null && power <= targetPower) value -= 2;
  return value;
}

// Pick Mbah Wiryo's card, or null to pass. targetPower is the power of
// the player's card when he answers, null when he leads the round.
export function chooseFoeCard(state, targetPower) {
  const foe = state.foe;
  const playable = foe.hand.filter((c) => affordable(state, 'foe', c));
  if (playable.length === 0) return null;
  const ranked = playable
    .map((card) => ({ card, value: score(state, card, targetPower) }))
    .sort((a, b) => b.value - a.value);

  if (state.difficulty === 'easy') {
    // The old man naps: often just plays whatever his hand finds first.
    if (state.rng() < 0.45) return playable[Math.floor(state.rng() * playable.length)];
    return ranked[Math.min(1, ranked.length - 1)].card;
  }
  if (state.difficulty === 'hard' && targetPower === null) {
    // Leading hard: open with the season card to start a chain early.
    const blessed = ranked.find((r) => r.card.suit === state.season && !r.card.special);
    if (blessed && state.round <= 3) return blessed.card;
  }
  // Ducking: if nothing can beat the card on the mat and the blow is
  // small, pass, pocket seeds, and keep the good cards for a season
  // that loves them.
  if (targetPower !== null) {
    const bestPower = Math.max(...playable.map((c) => powerOf(state, 'foe', c).total));
    if (bestPower <= targetPower && targetPower <= 7 && foe.hp > 8) return null;
  }
  // Leading: do not waste a trick into an empty mat unless it also hits.
  if (targetPower === null && ranked[0].card.special && ranked.length > 1
      && powerOf(state, 'foe', ranked[0].card).total < 6) {
    return ranked[1].card;
  }
  // On normal he is sharp but human: now and then he reaches for the
  // second-best card, the one his thumb found first. Hard never does.
  if (state.difficulty === 'normal' && ranked.length > 1 && state.rng() < 0.3) {
    return ranked[1].card;
  }
  return ranked[0].card;
}
