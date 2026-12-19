// Közös alap a két böngészős mini-demóhoz:
// vászon, bemenet (billentyűzet, egér, érintés), rajzoló segédfüggvények és a takaró panel.

export const WIDTH = 960;
export const HEIGHT = 540;

export const dialog = document.getElementById('game-dialog');
export const canvas = document.getElementById('game-canvas');
export const ctx = canvas.getContext('2d');
const overlay = document.getElementById('game-overlay');

// ---------- Segédfüggvények ----------

export const random = (min, max) => min + Math.random() * (max - min);
export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export function escapeHtml(value) {
  const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(value).replace(/[&<>"']/g, ch => map[ch]);
}

export function formatTime(seconds) {
  const min = Math.floor(seconds / 60);
  const sec = String(Math.floor(seconds % 60)).padStart(2, '0');
  return `${min}:${sec}`;
}

// ---------- Sprite-ok ----------

const SPRITE_NAMES = [
  'ae_dragon_red', 'ae_goblin', 'ae_hero_lovag', 'ae_hero_magus', 'ae_hero_pap', 'ae_hero_vadasz',
  'hb_alien', 'hb_brute', 'hb_turret', 'hb_rover', 'hb_greenhouse',
];

const sprites = {};
for (const name of SPRITE_NAMES) {
  const image = new Image();
  image.src = `img/${name}.svg`;
  sprites[name] = image;
}

// Kirajzol egy sprite-ot középre igazítva, adott magassággal. Ha még nem töltött be, egy szürke kört rajzol.
export function drawSprite(name, x, y, height, flip = false) {
  const image = sprites[name];
  if (!image.complete || !image.naturalWidth) {
    ctx.fillStyle = '#888';
    ctx.beginPath();
    ctx.arc(x, y, height / 3, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  const width = height * image.naturalWidth / image.naturalHeight;
  ctx.save();
  ctx.translate(x, y);
  if (flip) ctx.scale(-1, 1);
  ctx.drawImage(image, -width / 2, -height / 2, width, height);
  ctx.restore();
}

// Kitöltött sáv (életerő, tapasztalat). A value 0 és 1 közötti arány.
export function drawBar(x, y, width, height, value, color, background = 'rgba(0,0,0,.5)') {
  const ratio = Math.max(0, Math.min(1, value));
  ctx.fillStyle = background;
  ctx.fillRect(x, y, width, height);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, width * ratio, height);
}

// Szöveg árnyékkal, hogy bármilyen háttéren olvasható legyen.
export function drawText(text, x, y, size, color = '#fff', align = 'left') {
  ctx.font = `700 ${size}px "Chakra Petch", Inter, sans-serif`;
  ctx.textAlign = align;
  ctx.fillStyle = 'rgba(0,0,0,.55)';
  ctx.fillText(text, x + 2, y + 2);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

// ---------- Takaró panel (menü, szintlépés, vége) ----------

export function showOverlay(html) {
  overlay.innerHTML = html;
  overlay.hidden = false;
}

export function hideOverlay() {
  overlay.hidden = true;
}

export function onOverlayClick(selector, handler) {
  overlay.querySelectorAll(selector).forEach(button => {
    button.addEventListener('click', () => handler(button));
  });
}

// A vezérlő (controller.js) állítja be, mi történjen az „Új játék” és a „Bezárás” gombra.
export const endScreenActions = { restart: null, close: null };

export function showEndScreen(game, won, title, text) {
  game.over = true;
  game.halted = true;
  showOverlay(`
    <h4 style="color:${won ? '#ffd36b' : '#ff8a70'}">${escapeHtml(title)}</h4>
    <p>${escapeHtml(text)}</p>
    <div class="choices">
      <button class="btn primary" id="end-restart">Új játék</button>
      <button class="btn" id="end-close">Bezárás</button>
    </div>`);
  document.getElementById('end-restart').addEventListener('click', () => endScreenActions.restart());
  document.getElementById('end-close').addEventListener('click', () => endScreenActions.close());
}

// ---------- Bemenet ----------

export const keys = new Set();

// Mutató állapota vászon-koordinátákban. Érintésnél (jx, jy) egy virtuális joystick iránya.
export const pointer = {
  x: WIDTH / 2,
  y: HEIGHT / 2,
  down: false,
  touch: false,
  jx: 0,
  jy: 0,
  startX: 0,
  startY: 0,
};

// Képernyő-koordinátából vászon-koordináta (a vászon arányosan van méretezve, lehet fekete sáv a szélén).
function toCanvasPosition(event) {
  const rect = canvas.getBoundingClientRect();
  const scale = Math.min(rect.width / WIDTH, rect.height / HEIGHT);
  const offsetX = (rect.width - WIDTH * scale) / 2;
  const offsetY = (rect.height - HEIGHT * scale) / 2;
  return [
    (event.clientX - rect.left - offsetX) / scale,
    (event.clientY - rect.top - offsetY) / scale,
  ];
}

// A vezérlő itt adja át az aktuális játékot, hogy a bemenet eljusson hozzá.
let activeGame = null;
export function setActiveGame(game) {
  activeGame = game;
}

canvas.addEventListener('pointerdown', event => {
  const [x, y] = toCanvasPosition(event);
  pointer.touch = event.pointerType !== 'mouse';
  pointer.down = true;
  pointer.x = x;
  pointer.y = y;
  pointer.startX = x;
  pointer.startY = y;
  pointer.jx = 0;
  pointer.jy = 0;
  try {
    canvas.setPointerCapture(event.pointerId);
  } catch (e) {
    // nem minden böngésző támogatja – nem baj
  }
  activeGame?.onTap?.(x, y);
});

canvas.addEventListener('pointermove', event => {
  const [x, y] = toCanvasPosition(event);
  pointer.x = x;
  pointer.y = y;

  if (pointer.down && pointer.touch) {
    const dx = x - pointer.startX;
    const dy = y - pointer.startY;
    const length = Math.hypot(dx, dy);
    if (length > 8) {
      pointer.jx = dx / Math.max(length, 60);
      pointer.jy = dy / Math.max(length, 60);
    } else {
      pointer.jx = 0;
      pointer.jy = 0;
    }
  }
});

function releasePointer() {
  pointer.down = false;
  pointer.jx = 0;
  pointer.jy = 0;
}
canvas.addEventListener('pointerup', releasePointer);
canvas.addEventListener('pointercancel', releasePointer);

// Mozgási irány a billentyűzetből, vagy ha az nincs, az érintéses joystickból. Hossza legfeljebb 1.
export function getMoveAxis() {
  const right = keys.has('d') || keys.has('arrowright');
  const left = keys.has('a') || keys.has('arrowleft');
  const down = keys.has('s') || keys.has('arrowdown');
  const up = keys.has('w') || keys.has('arrowup');

  let x = right - left;
  let y = down - up;

  if (!x && !y && pointer.touch && pointer.down) {
    x = pointer.jx;
    y = pointer.jy;
  }

  const length = Math.hypot(x, y);
  return length > 1 ? [x / length, y / length] : [x, y];
}
