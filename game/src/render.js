// render.js — draws the whole scene on one 1280x480 canvas: rice terraces
// behind a woven mat, both hands face up (a village duel hides nothing),
// the season banner, granary bars, and the title and end screens.
// It also reports where things are, so input.js can hit-test them.

import { SUITS, SUIT_KEYS } from './deck.js';
import { powerOf } from './engine.js';
import { drawCard, drawCardBack, drawFarmer, drawSuitIcon, roundRect } from './cardart.js';

export const W = 1280;
export const H = 480;
const PLAYER_CARD = { w: 100, h: 140 };
const FOE_CARD = { w: 76, h: 106 };

function handX(count, cardW, gap) {
  return W / 2 - (count * cardW + (count - 1) * gap) / 2;
}

export function layout(state) {
  const foeGap = 8, playerGap = 10;
  return {
    foeCards: state.foe.hand.map((card, i) => ({
      card, x: handX(state.foe.hand.length, FOE_CARD.w, foeGap) + i * (FOE_CARD.w + foeGap),
      y: 16, w: FOE_CARD.w, h: FOE_CARD.h,
    })),
    playerCards: state.player.hand.map((card, i) => ({
      card, x: handX(state.player.hand.length, PLAYER_CARD.w, playerGap) + i * (PLAYER_CARD.w + playerGap),
      y: 326, w: PLAYER_CARD.w, h: PLAYER_CARD.h, index: i,
    })),
    foePlayed: { x: 452, y: 142, w: 104, h: 146 },
    playerPlayed: { x: 724, y: 142, w: 104, h: 146 },
    playButton: { x: 1052, y: 344, w: 204, h: 54 },
    passButton: { x: 1052, y: 408, w: 204, h: 44 },
  };
}

function terraces(ctx, time, withMat = true) {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#f7d774');
  sky.addColorStop(0.34, '#a8c686');
  sky.addColorStop(1, '#2e6b3e');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  // Sun low over the fields.
  const glow = ctx.createRadialGradient(1140, 52, 8, 1140, 52, 190);
  glow.addColorStop(0, 'rgba(255,236,170,.95)');
  glow.addColorStop(1, 'rgba(255,236,170,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(920, 0, 360, 260);
  // Stepped terrace bands, each a wavy flooded strip.
  const bands = ['#7fb069', '#5d9c59', '#47854e', '#35704a', '#285c40'];
  bands.forEach((color, i) => {
    const y = 118 + i * 76;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, y + Math.sin(time * 0.0002 + i) * 2);
    for (let x = 0; x <= W; x += 80) {
      ctx.quadraticCurveTo(x + 40, y - 16 + (i % 2) * 10, x + 80, y + ((x / 80 + i) % 2) * 8);
    }
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,220,.35)';
    ctx.lineWidth = 2;
    ctx.stroke();
  });
  if (!withMat) return;
  // The woven mat the duel is played on.
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.35)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 6;
  roundRect(ctx, 252, 138, 776, 176, 18);
  ctx.fillStyle = 'rgba(247,236,208,.92)';
  ctx.fill();
  ctx.restore();
  ctx.save();
  roundRect(ctx, 252, 138, 776, 176, 18);
  ctx.clip();
  ctx.strokeStyle = 'rgba(160,120,60,.28)';
  ctx.lineWidth = 5;
  for (let x = 252; x < 1028; x += 26) {
    ctx.beginPath(); ctx.moveTo(x, 138); ctx.lineTo(x - 60, 314); ctx.stroke();
  }
  ctx.restore();
  roundRect(ctx, 252, 138, 776, 176, 18);
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#a0783c';
  ctx.stroke();
}

function panel(ctx, x, y, w, h) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.3)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 3;
  roundRect(ctx, x, y, w, h, 14);
  ctx.fillStyle = 'rgba(20,42,28,.88)';
  ctx.fill();
  ctx.restore();
  roundRect(ctx, x, y, w, h, 14);
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(217,180,91,.8)';
  ctx.stroke();
}

function granaryBar(ctx, x, y, w, hp, maxHp, hurt) {
  const frac = Math.max(0, hp / maxHp);
  roundRect(ctx, x, y, w, 20, 10);
  ctx.fillStyle = 'rgba(0,0,0,.55)';
  ctx.fill();
  if (frac > 0) {
    const grad = ctx.createLinearGradient(x, y, x + w, y);
    grad.addColorStop(0, hurt ? '#e74c3c' : '#f2c14e');
    grad.addColorStop(1, hurt ? '#c0392b' : '#e08a1e');
    roundRect(ctx, x + 2, y + 2, Math.max(14, (w - 4) * frac), 16, 8);
    ctx.fillStyle = grad;
    ctx.fill();
  }
  ctx.font = '900 15px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = 'rgba(40,26,8,.85)';
  ctx.strokeText(`GRANARY ${hp} / ${maxHp}`, x + w / 2, y + 11);
  ctx.fillStyle = '#fff8e6';
  ctx.fillText(`GRANARY ${hp} / ${maxHp}`, x + w / 2, y + 11);
}

function seedPips(ctx, x, y, seeds, label) {
  ctx.fillStyle = '#f7ecd0';
  ctx.font = '700 12px Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x, y);
  for (let i = 0; i < 7; i++) {
    ctx.fillStyle = i < seeds ? '#ffd94d' : 'rgba(255,255,255,.18)';
    ctx.beginPath();
    ctx.ellipse(x + 62 + i * 17, y, 6, 8, 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function farmerPanel(ctx, state, who, x, y, ui) {
  const me = state[who];
  panel(ctx, x, y, 228, 118);
  drawFarmer(ctx, x + 44, y + 52, 84, who === 'foe');
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd94d';
  ctx.font = '900 19px Georgia, serif';
  ctx.fillText(me.name, x + 92, y + 24);
  ctx.fillStyle = '#cfe3c8';
  ctx.font = '600 11.5px Verdana, sans-serif';
  ctx.fillText(me.title, x + 92, y + 44);
  if (me.chain >= 2 && me.lastSuit) {
    ctx.fillStyle = SUITS[me.lastSuit].bright;
    ctx.font = '800 12px Verdana, sans-serif';
    ctx.fillText(`CHAIN x${me.chain} ${SUITS[me.lastSuit].label}`, x + 92, y + 62);
  }
  granaryBar(ctx, x + 14, y + 76, 200, me.hp, me.maxHp, ui.hurt === who);
  seedPips(ctx, x + 14, y + 108, me.seeds, 'SEEDS');
}

function seasonPanel(ctx, state, x, y) {
  const suit = SUITS[state.season];
  panel(ctx, x, y, 228, 92);
  drawSuitIcon(ctx, state.season, x + 40, y + 38, 52, suit.bright);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#cfe3c8';
  ctx.font = '700 11px Verdana, sans-serif';
  ctx.fillText(`ROUND ${state.round} · SEASON OF`, x + 76, y + 20);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 27px Georgia, serif';
  ctx.fillText(suit.label, x + 76, y + 44);
  ctx.font = '700 13px Verdana, sans-serif';
  ctx.fillStyle = '#7ee787';
  ctx.fillText(`${suit.label} +3`, x + 16, y + 76);
  ctx.fillStyle = '#ff9d8a';
  ctx.fillText(`${SUITS[suit.opposite].label} −2`, x + 104, y + 76);
  ctx.fillStyle = '#cfe3c8';
  ctx.font = '600 11px Verdana, sans-serif';
  ctx.fillText(state.leader === 'player' ? 'you lead' : 'Mbah leads', x + 172, y + 76);
}

function button(ctx, rect, label, sub, enabled, primary, hover) {
  ctx.save();
  if (enabled && primary) { ctx.shadowColor = 'rgba(0,0,0,.4)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 4; }
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 14);
  const grad = ctx.createLinearGradient(rect.x, rect.y, rect.x, rect.y + rect.h);
  if (!enabled) { grad.addColorStop(0, '#5a655c'); grad.addColorStop(1, '#454f47'); }
  else if (primary) { grad.addColorStop(0, hover ? '#ffc93d' : '#f2a71b'); grad.addColorStop(1, '#d97c06'); }
  else { grad.addColorStop(0, hover ? '#3a6b4c' : '#2e5c40'); grad.addColorStop(1, '#1d4630'); }
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.restore();
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 14);
  ctx.lineWidth = 2;
  ctx.strokeStyle = enabled ? 'rgba(255,248,230,.85)' : 'rgba(255,255,255,.25)';
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = enabled ? '#fff8e6' : 'rgba(255,248,230,.55)';
  ctx.font = `900 ${sub ? 21 : 19}px Georgia, serif`;
  ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2 - (sub ? 10 : 0));
  if (sub) {
    ctx.font = '600 11.5px Verdana, sans-serif';
    ctx.fillText(sub, rect.x + rect.w / 2, rect.y + rect.h / 2 + 15);
  }
}

function playedSlot(ctx, state, who, rect, ui, time) {
  const me = state[who];
  // Dashed landing outline.
  ctx.save();
  ctx.setLineDash([7, 6]);
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 10);
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = 'rgba(90,70,40,.55)';
  ctx.stroke();
  ctx.restore();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(90,70,40,.8)';
  ctx.font = '800 12px Verdana, sans-serif';
  if (!me.played && !me.passed) {
    ctx.fillText(who === 'player' ? 'YOUR CARD' : "MBAH'S CARD", rect.x + rect.w / 2, rect.y + 16);
  }
  if (me.passed) {
    ctx.fillStyle = '#5a4a2f';
    ctx.font = '900 26px Georgia, serif';
    ctx.fillText('PASS', rect.x + rect.w / 2, rect.y + rect.h / 2 - 8);
    ctx.font = '600 12px Verdana, sans-serif';
    ctx.fillText('+2 seeds pocketed', rect.x + rect.w / 2, rect.y + rect.h / 2 + 16);
    return;
  }
  if (!me.played) {
    ctx.fillStyle = 'rgba(90,70,40,.45)';
    ctx.font = '600 13px Verdana, sans-serif';
    ctx.fillText(who === 'player' ? 'pick a card below' : 'waiting…', rect.x + rect.w / 2, rect.y + rect.h / 2);
    return;
  }
  // Slide-in: ui.anim[who] goes 0..1 as the card flies to the mat.
  const t = Math.min(1, ui.anim[who] ?? 1);
  const ease = 1 - Math.pow(1 - t, 3);
  const fromY = who === 'player' ? 326 : 16;
  const y = fromY + (rect.y - fromY) * ease;
  const scale = 0.82 + 0.18 * ease;
  const w = rect.w * scale, h = rect.h * scale;
  const power = powerOf(state, who, me.played);
  drawCard(ctx, me.played, rect.x + (rect.w - w) / 2, y + (rect.h - h) / 2, w, h,
    { lift: true, power: power.total });
  if (t >= 1) {
    // Power total under the card, spelled out: value + season + chain.
    const parts = [String(me.played.value)];
    if (power.season) parts.push(power.season > 0 ? `+${power.season} season` : `${power.season} season`);
    if (power.chain) parts.push(`+${power.chain} chain`);
    ctx.fillStyle = '#3a2c14';
    ctx.font = '800 14px Verdana, sans-serif';
    ctx.fillText(`POWER ${power.total}  (${parts.join(' ')})`, rect.x + rect.w / 2, rect.y + rect.h + 11);
  }
  void time;
}

function logPanel(ctx, ui) {
  panel(ctx, 16, 242, 228, 98);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd94d';
  ctx.font = '800 11px Verdana, sans-serif';
  ctx.fillText('VILLAGE TALK', 30, 258);
  ctx.fillStyle = '#fff8e6';
  ctx.font = '700 14.5px Georgia, serif';
  const words = (ui.headline || '').split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? line + ' ' + word : word;
    if (ctx.measureText(trial).width > 200 && line) { lines.push(line); line = word; }
    else line = trial;
  }
  if (line) lines.push(line);
  lines.slice(0, 4).forEach((l, i) => ctx.fillText(l, 30, 282 + i * 19));
}

export function drawTable(ctx, state, ui, time) {
  const geo = layout(state);
  ui.geo = geo;
  ctx.save();
  if (ui.shake > 0) {
    const m = ui.shake * 7;
    ctx.translate((Math.random() - 0.5) * m, (Math.random() - 0.5) * m);
  }
  terraces(ctx, time);
  farmerPanel(ctx, state, 'foe', 16, 14, ui);
  seasonPanel(ctx, state, 16, 142);
  farmerPanel(ctx, state, 'player', 16, 348, ui);
  // Deck and discard, top right.
  drawCardBack(ctx, 1096, 16, 76, 106);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff8e6';
  ctx.font = '800 13px Verdana, sans-serif';
  ctx.fillText(`DECK ${state.deck.length}`, 1134, 134);
  if (state.discard.length) {
    const top = state.discard[state.discard.length - 1];
    drawCard(ctx, top, 1186, 16, 76, 106, { dim: true });
    ctx.fillStyle = '#fff8e6';
    ctx.fillText('DISCARD', 1224, 134);
  }
  // Mbah Wiryo's hand, face up: read him and counter him.
  ctx.fillStyle = 'rgba(20,42,28,.85)';
  ctx.font = '800 12px Verdana, sans-serif';
  ctx.fillText("MBAH WIRYO'S HAND — face up, read and counter him", W / 2, 132);
  for (const slot of geo.foeCards) {
    drawCard(ctx, slot.card, slot.x, slot.y, slot.w, slot.h,
      { power: powerOf(state, 'foe', slot.card).total });
  }
  playedSlot(ctx, state, 'foe', geo.foePlayed, ui, time);
  playedSlot(ctx, state, 'player', geo.playerPlayed, ui, time);
  // VS medallion between the played cards.
  ctx.beginPath();
  ctx.arc(W / 2, 225, 30, 0, Math.PI * 2);
  ctx.fillStyle = '#b03a2e';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#f7ecd0';
  ctx.stroke();
  ctx.fillStyle = '#fff8e6';
  ctx.font = '900 24px Georgia, serif';
  ctx.fillText('VS', W / 2, 226);
  logPanel(ctx, ui);
  // Your hand.
  geo.playerCards.forEach((slot, i) => {
    const selected = ui.selected === i;
    const hovered = ui.hover === i;
    const lift = selected ? 22 : hovered ? 10 : 0;
    const playable = ui.phase === 'pick' && slot.card.cost <= state.player.seeds;
    drawCard(ctx, slot.card, slot.x, slot.y - lift, slot.w, slot.h, {
      lift: selected || hovered,
      glow: selected,
      dim: ui.phase === 'pick' && !playable,
      power: powerOf(state, 'player', slot.card).total,
    });
    ctx.fillStyle = 'rgba(20,42,28,.9)';
    ctx.beginPath();
    ctx.arc(slot.x + 13, slot.y - lift + slot.h - 12, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd94d';
    ctx.font = '900 12px Verdana, sans-serif';
    ctx.fillText(String(i + 1), slot.x + 13, slot.y - lift + slot.h - 11);
  });
  // Action buttons and hints.
  const canPlay = ui.phase === 'pick' && ui.selected >= 0
    && state.player.hand[ui.selected]?.cost <= state.player.seeds;
  button(ctx, geo.playButton, 'PLAY CARD', canPlay ? 'Enter — send it to the mat' : 'pick a card first',
    canPlay, true, ui.hoverButton === 'play');
  button(ctx, geo.passButton, 'PASS  +2 seeds', null, ui.phase === 'pick', false, ui.hoverButton === 'pass');
  ctx.fillStyle = 'rgba(255,248,230,.92)';
  ctx.font = '600 12px Verdana, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('keys 1–7 pick · Enter play · P pass · M mute', 1256, 468);
  ctx.textAlign = 'center';
  drawFloaters(ctx, ui);
  drawParticles(ctx, ui);
  ctx.restore();
}

function drawFloaters(ctx, ui) {
  for (const f of ui.floaters) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - f.t / 1.4);
    ctx.font = '900 34px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(20,30,20,.8)';
    const y = f.y - f.t * 46;
    ctx.strokeText(f.text, f.x, y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, y);
    ctx.restore();
  }
}

function drawParticles(ctx, ui) {
  for (const p of ui.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.fillStyle = p.color;
    if (p.shape === 'grain') {
      ctx.beginPath();
      ctx.ellipse(0, 0, 3, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillRect(-4, -3, 8, 6);
    }
    ctx.restore();
  }
}

export function drawTitle(ctx, state, ui, time) {
  terraces(ctx, time, false);
  ctx.fillStyle = 'rgba(13,31,22,.45)';
  ctx.fillRect(0, 0, W, H);
  // Fanned season cards on the right.
  const fan = [
    { suit: 'rain', value: 9, cost: 3, name: 'Bah', special: null, text: '' },
    { suit: 'sun', value: 8, cost: 3, name: 'Surya', special: null, text: '' },
    { suit: 'wind', value: 7, cost: 2, name: 'Lesus', special: null, text: '' },
    { suit: 'earth', value: 9, cost: 3, name: 'Bumi', special: null, text: '' },
  ];
  fan.forEach((card, i) => {
    ctx.save();
    ctx.translate(918 + i * 88, 196 + Math.abs(i - 1.5) * 16);
    ctx.rotate((i - 1.5) * 0.1);
    drawCard(ctx, card, -62, -88, 124, 176, { lift: true });
    ctx.restore();
  });
  drawFarmer(ctx, 1130, 392, 120, true);
  drawFarmer(ctx, 990, 398, 110, false);
  // Title block.
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd94d';
  ctx.font = '900 84px Georgia, serif';
  ctx.fillText('PANEN RAYA', 56, 86);
  ctx.fillStyle = '#fff8e6';
  ctx.font = 'italic 700 27px Georgia, serif';
  ctx.fillText('Duel of the Four Seasons — a harvest card duel', 60, 140);
  ctx.font = '600 16.5px Verdana, sans-serif';
  ctx.fillStyle = '#e6f2dc';
  const rules = [
    'Each round a SEASON rules: its cards hit +3, the opposite −2.',
    'Play one card against Mbah Wiryo — higher POWER wounds',
    'the loser\'s granary by the difference. Empty his 20 to win.',
    'Chain the same season twice for +2. Cards cost seeds;',
    'pass to pocket +2. Tricks heal, scare, draw and swarm.',
    'Both hands lie face up: read him, then counter him.',
  ];
  rules.forEach((line, i) => ctx.fillText(line, 60, 186 + i * 27));
  // Season legend chips.
  SUIT_KEYS.forEach((key, i) => {
    const x = 60 + i * 168;
    roundRect(ctx, x, 356, 152, 40, 20);
    ctx.fillStyle = 'rgba(20,42,28,.88)';
    ctx.fill();
    ctx.strokeStyle = SUITS[key].bright;
    ctx.lineWidth = 2;
    ctx.stroke();
    drawSuitIcon(ctx, key, x + 28, 376, 30, SUITS[key].bright);
    ctx.fillStyle = '#fff8e6';
    ctx.font = '900 17px Verdana, sans-serif';
    ctx.fillText(SUITS[key].label, x + 52, 377);
  });
  ui.geo = {
    playButton: { x: 60, y: 410, w: 250, h: 52 },
    passButton: { x: 330, y: 410, w: 340, h: 52 },
  };
  button(ctx, ui.geo.playButton, '▶  PLAY THE DUEL', null, true, true, ui.hoverButton === 'play');
  const label = { easy: 'Mbah naps (easy)', normal: 'Mbah is sharp (normal)', hard: 'Mbah is ruthless (hard)' }[state.difficulty];
  button(ctx, ui.geo.passButton, label, null, true, false, ui.hoverButton === 'pass');
  ctx.fillStyle = 'rgba(255,248,230,.9)';
  ctx.font = '600 12.5px Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('mouse or keys 1–7 + Enter · P pass · M mute', 692, 437);
  drawParticles(ctx, ui);
}

export function drawEnd(ctx, state, ui, time) {
  drawTable(ctx, state, ui, time);
  const won = state.winner === 'player';
  ctx.fillStyle = won ? 'rgba(46,90,40,.55)' : 'rgba(40,16,12,.62)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 340, 74, 600, 332);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  drawFarmer(ctx, W / 2, 158, 104, !won);
  ctx.fillStyle = won ? '#ffd94d' : '#ff9d8a';
  ctx.font = `900 ${won ? 58 : 46}px Georgia, serif`;
  ctx.fillText(won ? 'PANEN RAYA!' : 'THE GRANARY FALLS', W / 2, 238);
  ctx.fillStyle = '#fff8e6';
  ctx.font = 'italic 700 20px Georgia, serif';
  ctx.fillText(won
    ? 'You out-harvested Mbah Wiryo — the village feasts tonight.'
    : 'Mbah Wiryo keeps the harvest crown… this season.', W / 2, 282);
  ctx.font = '700 16px Verdana, sans-serif';
  ctx.fillStyle = '#cfe3c8';
  ctx.fillText(
    `Rounds ${state.round}   ·   Clashes won ${state.stats.clashesWon}   ·   Biggest hit ${state.stats.biggestHit}   ·   Best chain x${Math.max(1, state.stats.bestChain)}`,
    W / 2, 316);
  ctx.fillText(`Granaries — you ${state.player.hp} · Mbah Wiryo ${state.foe.hp}`, W / 2, 344);
  ui.geo = {
    playButton: { x: W / 2 - 260, y: 362, w: 250, h: 50 },
    passButton: { x: W / 2 + 10, y: 362, w: 250, h: 50 },
  };
  button(ctx, ui.geo.playButton, '↻  PLAY AGAIN', null, true, true, ui.hoverButton === 'play');
  button(ctx, ui.geo.passButton, 'TITLE SCREEN', null, true, false, ui.hoverButton === 'pass');
  drawFloaters(ctx, ui);
  drawParticles(ctx, ui);
}
