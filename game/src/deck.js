// deck.js — the four seasons and every card in Panen Raya.
// A card is { id, suit, value, cost, name, special } where special is null
// for a plain season card, or one of the four village tricks below.

export const SUITS = {
  rain:  { label: 'RAIN',  opposite: 'sun',   deep: '#14497e', bright: '#3fa7e0', pale: '#dcefff' },
  sun:   { label: 'SUN',   opposite: 'rain',  deep: '#8a4a08', bright: '#f2a71b', pale: '#fff0d2' },
  wind:  { label: 'WIND',  opposite: 'earth', deep: '#0c5a52', bright: '#2ec4a6', pale: '#d8f6ee' },
  earth: { label: 'EARTH', opposite: 'wind',  deep: '#3d5a14', bright: '#8bc34a', pale: '#eef7da' },
};
export const SUIT_KEYS = Object.keys(SUITS);

// One village name per value, weakest first: a drizzle up to a flood,
// dawn up to the noon sun, a breeze up to a storm, a seed up to the earth.
const NAMES = {
  rain:  ['Gerimis', 'Rintik', 'Siraman', 'Hujan', 'Deras', 'Lebat', 'Guyur', 'Banjir', 'Bah'],
  sun:   ['Fajar', 'Hangat', 'Terik', 'Panas', 'Kemarau', 'Garing', 'Bara', 'Surya', 'Mentari'],
  wind:  ['Sepoi', 'Bayu', 'Hembus', 'Angin', 'Kencang', 'Puting', 'Lesus', 'Topan', 'Prahara'],
  earth: ['Benih', 'Tunas', 'Akar', 'Tanah', 'Sawah', 'Pematang', 'Bukit', 'Gunung', 'Bumi'],
};

// The four tricks. Each belongs to a season, so the season bonus and the
// harvest chain still apply to it; the trick itself fires when it is played.
export const SPECIALS = [
  { special: 'golden-rain', suit: 'rain',  value: 4, cost: 2, name: 'Hujan Emas',
    text: 'Heal your granary +5' },
  { special: 'scarecrow',   suit: 'earth', value: 5, cost: 2, name: 'Orang-orangan',
    text: 'Foe power is halved' },
  { special: 'fertilizer',  suit: 'wind',  value: 3, cost: 1, name: 'Pupuk Ajaib',
    text: 'Draw 2 cards' },
  { special: 'pests',       suit: 'sun',   value: 4, cost: 2, name: 'Hama Wereng',
    text: 'Foe discards best card' },
];

// Seed cost grows with value: cheap seedlings early, heavy harvests late.
export function costOf(value) {
  if (value <= 2) return 0;
  if (value <= 5) return 1;
  if (value <= 7) return 2;
  return 3;
}

// The full 40-card deck: 4 seasons x values 1-9, plus the four tricks.
export function buildDeck() {
  const deck = [];
  let id = 0;
  for (const suit of SUIT_KEYS) {
    for (let value = 1; value <= 9; value++) {
      deck.push({ id: id++, suit, value, cost: costOf(value), name: NAMES[suit][value - 1], special: null, text: '' });
    }
  }
  for (const s of SPECIALS) deck.push({ id: id++, ...s });
  return deck;
}

// Small seeded RNG (mulberry32) so a ?seed= game replays exactly.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle(cards, rng) {
  const out = cards.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
