// A demó-ablak vezérlése: megnyitás, játékciklus, szünet, újrakezdés, bezárás.

import {
  dialog, keys, setActiveGame, endScreenActions, showOverlay, hideOverlay,
} from './engine.js';
import { createForestGame } from './forest.js';
import { createMoonGame } from './moon.js';

const GAMES = {
  forest: createForestGame,
  moon: createMoonGame,
};

const pauseButton = document.getElementById('game-pause');

let game = null;
let paused = false;
let frameId = 0;
let lastTime = 0;

function startGame(kind) {
  paused = false;
  pauseButton.textContent = 'Szünet';
  game = GAMES[kind]();
  game.kind = kind;
  setActiveGame(game);
}

function loop(time) {
  frameId = requestAnimationFrame(loop);
  // Legfeljebb 50 ms-os lépés, hogy egy háttérbe tett lap után ne „ugorjon” a játék.
  const dt = Math.min(0.05, (time - lastTime) / 1000 || 0);
  lastTime = time;

  if (!game) return;
  if (!paused && !game.halted) game.update(dt);
  game.draw();
}

export function openGame(kind) {
  if (!dialog.open) {
    try {
      dialog.showModal();
    } catch (e) {
      dialog.setAttribute('open', '');
    }
  }
  startGame(kind);
  cancelAnimationFrame(frameId);
  lastTime = performance.now();
  frameId = requestAnimationFrame(loop);
}

function closeGame() {
  cancelAnimationFrame(frameId);
  game = null;
  setActiveGame(null);
  keys.clear();
  if (dialog.open) dialog.close();
}

function togglePause() {
  // Menü, szintlépés vagy vége képernyő alatt nincs szünet.
  if (!game || game.over || (game.halted && !paused)) return;

  paused = !paused;
  pauseButton.textContent = paused ? 'Folytatás' : 'Szünet';

  if (paused) {
    showOverlay('<h4>Szünet</h4><button class="btn primary" id="resume">Folytatás</button>');
    document.getElementById('resume').addEventListener('click', togglePause);
  } else if (!game.halted) {
    hideOverlay();
  }
}

endScreenActions.restart = () => startGame(game.kind);
endScreenActions.close = closeGame;

pauseButton.addEventListener('click', togglePause);
document.getElementById('game-restart').addEventListener('click', () => {
  if (game) startGame(game.kind);
});
document.getElementById('game-close').addEventListener('click', closeGame);

dialog.addEventListener('close', () => {
  cancelAnimationFrame(frameId);
  game = null;
  setActiveGame(null);
});

addEventListener('keydown', event => {
  if (!dialog.open) return;
  const key = event.key.toLowerCase();
  keys.add(key);

  // Ne görgesse az oldalt a szóköz és a nyilak játék közben.
  if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
    event.preventDefault();
  }
  if (key === 'p') togglePause();
  game?.onKey?.(key);
});

addEventListener('keyup', event => keys.delete(event.key.toLowerCase()));
