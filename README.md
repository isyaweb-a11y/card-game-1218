# PANEN RAYA — Duel of the Four Seasons

![make.fun bounty](https://make.fun/badge/best-card-game-20261218-0000.svg)
![rank](https://make.fun/badge/best-card-game-20261218-0000/isyaweb-a11y/card-game-1218/rank.svg)
![reward](https://make.fun/badge/best-card-game-20261218-0000/isyaweb-a11y/card-game-1218/reward.svg)

A harvest card duel against Mbah Wiryo, the old farmer, entered in the
[make.fun "Make the best card game" bounty](https://make.fun/bounty/best-card-game-20261218-0000).

Each round a **season** rules the terraces — Rain, Sun, Wind or Earth.
Cards of the ruling season hit for **+3**, the opposite season fades by
**−2**. You and Mbah Wiryo each play one card to the woven mat; the higher
**power** wounds the loser's granary by the difference. Empty his granary
of 20 before he empties yours of 24.

- **Harvest chains** — play the same season twice in a row for +2 power.
- **Seeds** — cards cost 0–3 seeds; you gain 3 a round, passing pockets +2.
- **Village tricks** — Hujan Emas heals, Orang-orangan halves foe power,
  Pupuk Ajaib draws two, Hama Wereng eats his best card.
- **Open hands** — both hands lie face up. Read him, then counter him.
  Who leads alternates every round, and Mbah Wiryo reads the season,
  guards his tricks and ducks clashes he cannot win.
- Three difficulties, procedural gamelan-pluck sound (no audio files),
  mouse and keyboard (1–7 pick, Enter play, P pass, M mute, R restart).

## Play it

Open `game/index.html` in a desktop browser — it is plain static files
with no network requests and no build step. Any static server works too.

## Hand it in

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to `/output` and writes `dossier.json` with the vendored
make.fun library in `vendor/makefun-game.ts`. Locally:

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/src/deck.js` — the four seasons and all 40 cards
- `game/src/engine.js` — rules: seasons, power, chains, damage
- `game/src/ai.js` — Mbah Wiryo's brain
- `game/src/render.js` — the terraces, mat, panels, title and end screens
- `game/src/cardart.js` — every picture, drawn with canvas paths
- `game/src/audio.js` — synthesized plucks, drums and rain
- `game/src/input.js` — mouse and keyboard intentions
- `game/src/main.js` — pacing the duel

MIT licensed; see `LICENSE`.
