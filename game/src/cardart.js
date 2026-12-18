// cardart.js — every picture is drawn with canvas paths: the four season
// icons (droplet, sun, wind swirl, twin peaks), card faces and backs, and
// the two farmers. No image files, so the game loads nothing at all.

import { SUITS } from './deck.js';

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// One season icon centred on (cx, cy), roughly `size` pixels across.
export function drawSuitIcon(ctx, suit, cx, cy, size, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  const s = size / 2;
  if (suit === 'rain') {
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.bezierCurveTo(s * 0.75, -s * 0.1, s * 0.8, s * 0.35, s * 0.55, s * 0.7);
    ctx.bezierCurveTo(s * 0.3, s * 1.05, -s * 0.3, s * 1.05, -s * 0.55, s * 0.7);
    ctx.bezierCurveTo(-s * 0.8, s * 0.35, -s * 0.75, -s * 0.1, 0, -s);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.75)';
    ctx.beginPath();
    ctx.ellipse(-s * 0.28, s * 0.35, s * 0.16, s * 0.3, 0.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (suit === 'sun') {
    ctx.lineWidth = size * 0.11;
    ctx.lineCap = 'round';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * s * 0.62, Math.sin(a) * s * 0.62);
      ctx.lineTo(Math.cos(a) * s * 1.02, Math.sin(a) * s * 1.02);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.52, 0, Math.PI * 2);
    ctx.fill();
  } else if (suit === 'wind') {
    ctx.lineWidth = size * 0.13;
    ctx.lineCap = 'round';
    for (const [dy, len] of [[-0.45, 0.95], [0, 1.05], [0.45, 0.8]]) {
      ctx.beginPath();
      ctx.moveTo(-s * len, s * dy);
      ctx.bezierCurveTo(-s * 0.2, s * (dy - 0.28), s * 0.45, s * (dy + 0.22), s * len * 0.72, s * dy);
      ctx.arc(s * len * 0.72, s * (dy - 0.18), s * 0.18, Math.PI * 0.5, Math.PI * 2.1);
      ctx.stroke();
    }
  } else {
    // earth: twin peaks over a terrace line
    ctx.beginPath();
    ctx.moveTo(-s * 1.05, s * 0.75);
    ctx.lineTo(-s * 0.35, -s * 0.55);
    ctx.lineTo(s * 0.05, s * 0.1);
    ctx.lineTo(s * 0.42, -s * 0.85);
    ctx.lineTo(s * 1.05, s * 0.75);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.8)';
    ctx.beginPath();
    ctx.moveTo(s * 0.42, -s * 0.85);
    ctx.lineTo(s * 0.58, -s * 0.45);
    ctx.lineTo(s * 0.42, -s * 0.58);
    ctx.lineTo(s * 0.27, -s * 0.44);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

// A face-up card. opts: { dim, glow, power } — power draws the live
// season/chain total as a badge so the maths is readable at a glance.
export function drawCard(ctx, card, x, y, w, h, opts = {}) {
  const suit = SUITS[card.suit];
  ctx.save();
  if (opts.lift) { ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 8; }
  const body = ctx.createLinearGradient(x, y, x, y + h);
  body.addColorStop(0, '#fffdf4');
  body.addColorStop(1, suit.pale);
  roundRect(ctx, x, y, w, h, w * 0.09);
  ctx.fillStyle = body;
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.lineWidth = opts.glow ? 4 : 2;
  ctx.strokeStyle = opts.glow ? '#ffd94d' : suit.deep;
  ctx.stroke();
  // Season banner across the top.
  ctx.save();
  roundRect(ctx, x, y, w, h, w * 0.09);
  ctx.clip();
  ctx.fillStyle = suit.bright;
  ctx.fillRect(x, y, w, h * 0.24);
  ctx.fillStyle = 'rgba(255,255,255,.35)';
  ctx.fillRect(x, y + h * 0.24, w, 2);
  // Terrace stripes along the bottom edge.
  ctx.strokeStyle = suit.bright;
  ctx.globalAlpha = 0.35;
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(x, y + h - 6 - i * 7);
    ctx.bezierCurveTo(x + w * 0.3, y + h - 14 - i * 7, x + w * 0.7, y + h + 2 - i * 7, x + w, y + h - 8 - i * 7);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // Big value, top-left of the banner; season icon beside it.
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 ${Math.round(h * 0.21)}px Georgia, serif`;
  ctx.fillText(String(card.value), x + w * 0.24, y + h * 0.125);
  drawSuitIcon(ctx, card.suit, x + w * 0.68, y + h * 0.12, h * 0.17, '#ffffff');
  // Centre icon, large and in the season colour.
  drawSuitIcon(ctx, card.suit, x + w / 2, y + h * 0.47, h * 0.34, suit.bright);
  // Name and, for tricks, what it does.
  ctx.fillStyle = suit.deep;
  ctx.font = `700 ${Math.round(h * 0.088)}px Georgia, serif`;
  ctx.fillText(card.name, x + w / 2, y + h * 0.7);
  ctx.font = `600 ${Math.round(h * 0.062)}px Verdana, sans-serif`;
  ctx.fillStyle = '#5a4a2f';
  if (card.special) {
    wrapText(ctx, card.text, x + w / 2, y + h * 0.79, w * 0.9, h * 0.075);
  } else {
    ctx.fillText(suit.label, x + w / 2, y + h * 0.79);
  }
  // Seed cost, bottom-left: little grains.
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = i < card.cost ? '#b8860b' : 'rgba(120,100,60,.25)';
    ctx.beginPath();
    ctx.ellipse(x + w * 0.16 + i * w * 0.15, y + h * 0.915, w * 0.045, h * 0.032, 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#7a6428';
  ctx.font = `700 ${Math.round(h * 0.06)}px Verdana, sans-serif`;
  ctx.textAlign = 'right';
  ctx.fillText(card.cost === 0 ? 'FREE' : `${card.cost} seed${card.cost > 1 ? 's' : ''}`, x + w * 0.94, y + h * 0.915);
  ctx.textAlign = 'center';
  // Live power badge: what this card hits for right now.
  if (opts.power !== undefined && opts.power !== card.value) {
    const good = opts.power > card.value;
    ctx.beginPath();
    ctx.arc(x + w - 4, y + h * 0.3, h * 0.105, 0, Math.PI * 2);
    ctx.fillStyle = good ? '#2e9e4f' : '#c0392b';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#fffdf4';
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 ${Math.round(h * 0.105)}px Verdana, sans-serif`;
    ctx.fillText(String(opts.power), x + w - 4, y + h * 0.305);
  }
  if (opts.dim) {
    roundRect(ctx, x, y, w, h, w * 0.09);
    ctx.fillStyle = 'rgba(20,26,20,.45)';
    ctx.fill();
  }
  ctx.restore();
}

export function drawCardBack(ctx, x, y, w, h) {
  ctx.save();
  roundRect(ctx, x, y, w, h, w * 0.09);
  const body = ctx.createLinearGradient(x, y, x + w, y + h);
  body.addColorStop(0, '#1d5c3a');
  body.addColorStop(1, '#0f3a24');
  ctx.fillStyle = body;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#d9b45b';
  ctx.stroke();
  ctx.save();
  roundRect(ctx, x, y, w, h, w * 0.09);
  ctx.clip();
  ctx.strokeStyle = 'rgba(217,180,91,.4)';
  ctx.lineWidth = 1.5;
  for (let i = -2; i < 8; i++) {
    ctx.beginPath();
    ctx.moveTo(x + i * w * 0.22, y + h);
    ctx.lineTo(x + i * w * 0.22 + w * 0.5, y);
    ctx.stroke();
  }
  ctx.restore();
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h / 2, w * 0.3, 0, Math.PI * 2);
  ctx.fillStyle = '#f7ecd0';
  ctx.fill();
  ctx.strokeStyle = '#d9b45b';
  ctx.stroke();
  drawSuitIcon(ctx, 'earth', x + w / 2, y + h / 2, w * 0.42, '#1d5c3a');
  ctx.restore();
}

function wrapText(ctx, text, cx, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) { lines.push(line); line = word; }
    else line = trial;
  }
  lines.push(line);
  lines.forEach((l, i) => ctx.fillText(l, cx, y + i * lineHeight));
}

// A farmer in a conical hat: Laras with a red scarf, Mbah Wiryo grey-bearded.
export function drawFarmer(ctx, cx, cy, size, elder) {
  ctx.save();
  ctx.translate(cx, cy);
  const s = size / 2;
  // Shoulders / shirt.
  ctx.fillStyle = elder ? '#5b4a36' : '#b03a2e';
  ctx.beginPath();
  ctx.moveTo(-s * 0.85, s);
  ctx.quadraticCurveTo(-s * 0.8, s * 0.25, -s * 0.32, s * 0.18);
  ctx.lineTo(s * 0.32, s * 0.18);
  ctx.quadraticCurveTo(s * 0.8, s * 0.25, s * 0.85, s);
  ctx.closePath();
  ctx.fill();
  if (!elder) {
    ctx.fillStyle = '#f2c14e';
    ctx.fillRect(-s * 0.34, s * 0.16, s * 0.68, s * 0.14);
  }
  // Face.
  ctx.fillStyle = elder ? '#c98d5f' : '#e0a878';
  ctx.beginPath();
  ctx.ellipse(0, -s * 0.12, s * 0.42, s * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
  if (elder) {
    ctx.fillStyle = '#e8e4da';
    ctx.beginPath();
    ctx.moveTo(-s * 0.4, s * 0.05);
    ctx.quadraticCurveTo(0, s * 0.95, s * 0.4, s * 0.05);
    ctx.quadraticCurveTo(0, s * 0.32, -s * 0.4, s * 0.05);
    ctx.fill();
  }
  // Eyes and smile.
  ctx.fillStyle = '#2b1d12';
  for (const dx of [-0.16, 0.16]) {
    ctx.beginPath();
    ctx.arc(s * dx, -s * 0.18, s * 0.045, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#2b1d12';
  ctx.lineWidth = Math.max(1.5, s * 0.04);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, -s * (elder ? 0.02 : 0.08), s * 0.16, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();
  // Conical hat (caping) with woven rings.
  const hat = ctx.createLinearGradient(0, -s * 1.05, 0, -s * 0.3);
  hat.addColorStop(0, '#ecd28a');
  hat.addColorStop(1, '#c9a24d');
  ctx.fillStyle = hat;
  ctx.beginPath();
  ctx.moveTo(0, -s * 1.08);
  ctx.lineTo(s * 1.02, -s * 0.34);
  ctx.quadraticCurveTo(0, -s * 0.12, -s * 1.02, -s * 0.34);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(122,90,30,.55)';
  ctx.lineWidth = 1.5;
  for (const t of [0.35, 0.6, 0.85]) {
    ctx.beginPath();
    ctx.moveTo(-s * 1.02 * t, -s * 1.08 + s * 0.74 * t);
    ctx.quadraticCurveTo(0, -s * 1.08 + s * 0.96 * t, s * 1.02 * t, -s * 1.08 + s * 0.74 * t);
    ctx.stroke();
  }
  ctx.restore();
}
