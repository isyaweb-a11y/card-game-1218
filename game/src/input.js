// input.js — mouse and keyboard, translated into game intentions.
// main.js owns the rules; this file only reports what the player meant:
// pick a card, play it, pass, restart, mute, or press a screen button.

const inside = (rect, x, y) => rect && x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;

export function attachInput(canvas, ui, actions) {
  const toGame = (event) => {
    const box = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - box.left) * (canvas.width / box.width),
      y: (event.clientY - box.top) * (canvas.height / box.height),
    };
  };

  canvas.addEventListener('pointermove', (event) => {
    const { x, y } = toGame(event);
    ui.hover = -1;
    ui.hoverButton = null;
    const geo = ui.geo;
    if (!geo) return;
    if (inside(geo.playButton, x, y)) ui.hoverButton = 'play';
    else if (inside(geo.passButton, x, y)) ui.hoverButton = 'pass';
    if (geo.playerCards) {
      geo.playerCards.forEach((slot, i) => {
        if (inside({ ...slot, y: slot.y - 24, h: slot.h + 24 }, x, y)) ui.hover = i;
      });
    }
  });

  canvas.addEventListener('pointerdown', (event) => {
    const { x, y } = toGame(event);
    actions.unlockAudio();
    const geo = ui.geo;
    if (!geo) return;
    if (inside(geo.playButton, x, y)) return actions.primary();
    if (inside(geo.passButton, x, y)) return actions.secondary();
    if (geo.playerCards) {
      for (let i = 0; i < geo.playerCards.length; i++) {
        const slot = geo.playerCards[i];
        if (inside({ ...slot, y: slot.y - 24, h: slot.h + 24 }, x, y)) {
          // Click once to pick, click the picked card again to play it.
          if (ui.selected === i) actions.playSelected();
          else actions.pick(i);
          return;
        }
      }
    }
  });

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    actions.unlockAudio();
    if (key >= '1' && key <= '7') actions.pick(Number(key) - 1);
    else if (key === 'enter' || key === ' ') { event.preventDefault(); actions.primary(); }
    else if (key === 'p') actions.secondary();
    else if (key === 'arrowleft') actions.moveSelection(-1);
    else if (key === 'arrowright') actions.moveSelection(1);
    else if (key === 'm') actions.toggleMute();
    else if (key === 'r') actions.restart();
    else if (key === 'escape') actions.toTitle();
  });
}
