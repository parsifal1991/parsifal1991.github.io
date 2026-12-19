// Holdbázis – böngészős mini-demó.
// A Godot-játék egyszerűsített változata: nappal bányászás és lövegtorony-építés,
// éjszaka idegen hullámok támadják a kupolát. 3 éjszakát kell kibírni.

import {
  WIDTH, HEIGHT, ctx, random, distance, pointer,
  drawSprite, drawBar, drawText, showOverlay, hideOverlay, showEndScreen, getMoveAxis,
} from './engine.js';

const WORLD_WIDTH = 1500;
const WORLD_HEIGHT = 950;
const DAY_LENGTH = 40;    // másodperc
const NIGHT_LENGTH = 32;
const NIGHTS_TO_WIN = 3;

const TURRET_COST = { fem: 4, reg: 3 };
const REPAIR_COST = 3;    // jég
const REPAIR_AMOUNT = 50;

const RESOURCES = {
  reg: { name: 'Regolit', color: '#b7bec6' },
  jeg: { name: 'Jég',     color: '#9fe2ff' },
  fem: { name: 'Fém',     color: '#d9a66b' },
};

export function createMoonGame() {
  const game = { halted: true, over: false };

  const base = { x: WORLD_WIDTH / 2, y: WORLD_HEIGHT / 2, hp: 200, maxHp: 200 };

  const state = {
    time: 0,
    night: 0,
    isNight: false,
    phaseTimeLeft: DAY_LENGTH,
    player: { x: base.x + 90, y: base.y + 40, hp: 100, speed: 170, shootCooldown: 0, invincible: 0, facing: 1 },
    resources: { reg: 4, jeg: 2, fem: 4 },
    rocks: createRocks(),
    turrets: [],
    aliens: [],
    shots: [],
    effects: [],
    kills: 0,
    spawnTimer: 0,
    mineCooldown: 0,
    message: '',
    messageTime: 0,
    camera: [0, 0],
  };
  updateCamera();

  const craters = Array.from({ length: 40 }, () => ({
    x: random(0, WORLD_WIDTH),
    y: random(0, WORLD_HEIGHT),
    r: random(14, 60),
  }));

  // Bányászható kövek, nem túl közel a bázishoz
  function createRocks() {
    const rocks = [];
    const types = ['reg', 'reg', 'fem', 'jeg'];
    for (let i = 0; i < 26; i++) {
      let x, y;
      do {
        x = random(80, WORLD_WIDTH - 80);
        y = random(80, WORLD_HEIGHT - 80);
      } while (Math.hypot(x - WORLD_WIDTH / 2, y - WORLD_HEIGHT / 2) < 200);
      rocks.push({ x, y, type: types[i % 4], amount: 5, radius: random(24, 36), seed: Math.random() * 9, regrow: 0 });
    }
    return rocks;
  }

  document.getElementById('game-title').textContent = 'Holdbázis – böngészős demó';
  document.getElementById('game-hint').textContent =
    'WASD: mozgás · Kő mellett állva bányászol · Egér: célzás, nyomva tartva lövés · B: lövegtorony · R: bázis javítása · P: szünet';

  showOverlay(`
    <h4>Holdbázis</h4>
    <p>Védd meg a bázist ${NIGHTS_TO_WIN} éjszakán át! Nappal bányássz nyersanyagot és építs lövegtornyokat, éjszaka idegenek támadnak.</p>
    <div class="controls-help">
      <kbd>WASD</kbd> mozgás · kő mellett állva <b>automatikus bányászat</b> ·
      <kbd>egér</kbd> célzás, nyomva tartva lövés ·
      <kbd>B</kbd> lövegtorony (4 fém + 3 regolit) · <kbd>R</kbd> javítás (3 jég)<br>
      Érintőképernyőn: húzd az ujjad a mozgáshoz, a lövés automatikus, az építés a gombokkal megy.
    </div>
    <button class="btn primary" id="moon-start">Indulás</button>`);

  document.getElementById('moon-start').addEventListener('click', () => {
    game.halted = false;
    hideOverlay();
  });

  // A kamera követi a játékost, de nem megy ki a pályáról
  function updateCamera() {
    const player = state.player;
    state.camera = [
      Math.max(0, Math.min(WORLD_WIDTH - WIDTH, player.x - WIDTH / 2)),
      Math.max(0, Math.min(WORLD_HEIGHT - HEIGHT, player.y - HEIGHT / 2)),
    ];
  }

  function showMessage(text) {
    state.message = text;
    state.messageTime = 2.4;
  }

  // ---------- Építés és javítás ----------

  function buildTurret() {
    const res = state.resources;
    if (res.fem < TURRET_COST.fem || res.reg < TURRET_COST.reg) {
      showMessage('Kell: 4 fém + 3 regolit');
      return;
    }
    if (distance(state.player, base) < 110) {
      showMessage('Túl közel a kupolához!');
      return;
    }
    res.fem -= TURRET_COST.fem;
    res.reg -= TURRET_COST.reg;
    state.turrets.push({ x: state.player.x, y: state.player.y, cooldown: 0, angle: 0 });
    showMessage('Lövegtorony megépítve');
  }

  function repairBase() {
    if (base.hp >= base.maxHp) {
      showMessage('A kupola ép');
      return;
    }
    if (state.resources.jeg < REPAIR_COST) {
      showMessage('Kell: 3 jég');
      return;
    }
    state.resources.jeg -= REPAIR_COST;
    base.hp = Math.min(base.maxHp, base.hp + REPAIR_AMOUNT);
    showMessage(`Kupola javítva +${REPAIR_AMOUNT}`);
  }

  game.onKey = key => {
    if (game.halted) return;
    if (key === 'b') buildTurret();
    if (key === 'r') repairBase();
  };

  // Vásznon lévő gombok érintőképernyőhöz
  const BUTTONS = [
    { x: WIDTH - 250, y: HEIGHT - 58, w: 110, h: 44, label: 'Torony (B)', action: buildTurret },
    { x: WIDTH - 130, y: HEIGHT - 58, w: 110, h: 44, label: 'Javítás (R)', action: repairBase },
  ];

  game.onTap = (x, y) => {
    for (const button of BUTTONS) {
      const inside = x > button.x && x < button.x + button.w && y > button.y && y < button.y + button.h;
      if (inside) {
        button.action();
        pointer.down = false;  // a gombnyomás ne indítson mozgást
        return;
      }
    }
  };

  // ---------- Idegenek ----------

  function spawnAlien() {
    // a pálya valamelyik széléről érkezik
    const side = Math.floor(random(0, 4));
    const x = side === 0 ? -30 : side === 1 ? WORLD_WIDTH + 30 : random(0, WORLD_WIDTH);
    const y = side === 2 ? -30 : side === 3 ? WORLD_HEIGHT + 30 : random(0, WORLD_HEIGHT);

    // a 2. éjszakától megjelenik a nagy, lassú Kolosszus
    const isBrute = state.night >= 2 && Math.random() < 0.18 + state.night * 0.05;
    const hp = isBrute ? 16 + state.night * 4 : 3 + state.night * 1.2;

    state.aliens.push({
      x, y,
      isBrute,
      hp,
      maxHp: hp,
      speed: isBrute ? 48 : 80 + state.night * 8,
      damage: isBrute ? 14 : 5,
      size: isBrute ? 92 : 52,
      attackCooldown: 0,
      hitFlash: 0,
    });
  }

  // ---------- Frissítés ----------

  function switchPhase() {
    if (state.isNight) {
      // Reggel: a megmaradt idegenek eltűnnek
      state.isNight = false;
      state.phaseTimeLeft = DAY_LENGTH;
      state.aliens.forEach(alien => state.effects.push({ x: alien.x, y: alien.y, time: 0.4, blast: 30 }));
      state.aliens = [];

      if (state.night >= NIGHTS_TO_WIN) {
        showEndScreen(game, true, 'A bázis kitartott!',
          `Túlélted mind a ${NIGHTS_TO_WIN} éjszakát. Legyőzött idegenek: ${state.kills} · Tornyok: ${state.turrets.length}. A teljes játékban 10 perces nappalok, 7 épület, fegyverkészítés és felfedezés vár.`);
        return false;
      }
      showMessage('Felkelt a Nap – bányászd ki a köveket!');
    } else {
      state.isNight = true;
      state.night++;
      state.phaseTimeLeft = NIGHT_LENGTH;
      state.spawnTimer = 1;
      showMessage(`${state.night}. éjszaka – jönnek az idegenek!`);
    }
    return true;
  }

  function updateMining(dt) {
    const player = state.player;
    state.mineCooldown -= dt;

    for (const rock of state.rocks) {
      if (rock.amount > 0 && distance(rock, player) < rock.radius + 30 && state.mineCooldown <= 0) {
        state.mineCooldown = 0.45;
        rock.amount--;
        state.resources[rock.type]++;

        const { name, color } = RESOURCES[rock.type];
        state.effects.push({ x: rock.x, y: rock.y - rock.radius, time: 0.8, text: `+1 ${name}`, color });
        for (let i = 0; i < 5; i++) {
          state.effects.push({ x: rock.x, y: rock.y, vx: random(-80, 80), vy: random(-120, -20), time: 0.5, dust: color });
        }
        if (rock.amount === 0) rock.regrow = 25;
      }

      // a kifogyott kő egy idő után újratöltődik
      if (rock.amount === 0) {
        rock.regrow -= dt;
        if (rock.regrow <= 0) rock.amount = 5;
      }
    }
  }

  function updateShooting(dt) {
    const player = state.player;
    const [camX, camY] = state.camera;
    player.shootCooldown -= dt;

    let aim = null;
    if (pointer.down && !pointer.touch) {
      // egérrel: oda lő, ahova célzol
      aim = { x: pointer.x + camX, y: pointer.y + camY };
    } else if (pointer.touch && state.aliens.length) {
      // érintésnél: automatikusan a legközelebbi idegenre
      let best = 380;
      for (const alien of state.aliens) {
        const d = distance(alien, player);
        if (d < best) {
          best = d;
          aim = alien;
        }
      }
    }

    if (aim && player.shootCooldown <= 0) {
      player.shootCooldown = pointer.touch ? 0.32 : 0.2;
      const angle = Math.atan2(aim.y - player.y, aim.x - player.x);
      player.facing = Math.cos(angle) < 0 ? -1 : 1;
      state.shots.push({
        x: player.x + Math.cos(angle) * 22,
        y: player.y - 6 + Math.sin(angle) * 22,
        vx: Math.cos(angle) * 640,
        vy: Math.sin(angle) * 640,
        time: 0.9,
        damage: 1.6,
        color: '#7ff0ff',
      });
    }

    for (const turret of state.turrets) {
      turret.cooldown -= dt;
      let target = null;
      let best = 300;
      for (const alien of state.aliens) {
        const d = distance(alien, turret);
        if (d < best) {
          best = d;
          target = alien;
        }
      }
      if (!target) continue;

      turret.angle = Math.atan2(target.y - turret.y, target.x - turret.x);
      if (turret.cooldown <= 0) {
        turret.cooldown = 0.55;
        state.shots.push({
          x: turret.x + Math.cos(turret.angle) * 26,
          y: turret.y - 14 + Math.sin(turret.angle) * 26,
          vx: Math.cos(turret.angle) * 560,
          vy: Math.sin(turret.angle) * 560,
          time: 0.7,
          damage: 1.3,
          color: '#ffd36b',
        });
      }
    }

    for (const shot of state.shots) {
      shot.x += shot.vx * dt;
      shot.y += shot.vy * dt;
      shot.time -= dt;
      for (const alien of state.aliens) {
        if (shot.time > 0 && alien.hp > 0 && distance(shot, alien) < alien.size * 0.4) {
          alien.hp -= shot.damage;
          alien.hitFlash = 0.1;
          shot.time = 0;
          state.effects.push({ x: shot.x, y: shot.y, time: 0.25, blast: 12 });
        }
      }
    }
    state.shots = state.shots.filter(shot => shot.time > 0);
  }

  function updateAliens(dt) {
    const player = state.player;

    if (state.isNight) {
      state.spawnTimer -= dt;
      if (state.spawnTimer <= 0) {
        state.spawnTimer = Math.max(0.45, 1.9 - state.night * 0.4);
        spawnAlien();
        if (state.night > 1 && Math.random() < 0.5) spawnAlien();
      }
    }

    for (const alien of state.aliens) {
      alien.hitFlash -= dt;
      alien.attackCooldown -= dt;

      // a közelebbi célt támadja: a játékost vagy a kupolát
      const target = distance(alien, player) < distance(alien, base) - 60 ? player : base;
      const d = distance(alien, target) || 1;
      const reach = target === base ? 95 : alien.size * 0.35 + 14;

      if (d > reach) {
        alien.x += (target.x - alien.x) / d * alien.speed * dt;
        alien.y += (target.y - alien.y) / d * alien.speed * dt;
      } else if (alien.attackCooldown <= 0) {
        alien.attackCooldown = 1;
        if (target === base) {
          base.hp -= alien.damage;
        } else if (player.invincible <= 0) {
          player.hp -= alien.damage;
          player.invincible = 0.6;
        }
      }

      if (alien.hp <= 0) {
        state.kills++;
        state.effects.push({ x: alien.x, y: alien.y, time: 0.5, blast: alien.size * 0.6 });
        // fél eséllyel fémet dob
        if (Math.random() < 0.5) {
          state.resources.fem++;
          state.effects.push({ x: alien.x, y: alien.y - 30, time: 0.8, text: '+1 Fém', color: RESOURCES.fem.color });
        }
      }
    }
    state.aliens = state.aliens.filter(alien => alien.hp > 0);
  }

  game.update = dt => {
    const player = state.player;
    state.time += dt;
    state.phaseTimeLeft -= dt;

    if (state.phaseTimeLeft <= 0 && !switchPhase()) return;

    // Mozgás a pálya határain belül
    const [ax, ay] = getMoveAxis();
    player.x = Math.max(20, Math.min(WORLD_WIDTH - 20, player.x + ax * player.speed * dt));
    player.y = Math.max(20, Math.min(WORLD_HEIGHT - 20, player.y + ay * player.speed * dt));
    player.invincible -= dt;

    updateMining(dt);

    updateCamera();

    updateShooting(dt);
    updateAliens(dt);

    for (const effect of state.effects) {
      effect.time -= dt;
      if (effect.dust) {
        effect.x += effect.vx * dt;
        effect.y += effect.vy * dt;
        effect.vy += 200 * dt;  // gravitáció
      }
    }
    state.effects = state.effects.filter(effect => effect.time > 0);
    state.messageTime -= dt;

    if (base.hp <= 0) {
      showEndScreen(game, false, 'Elesett a bázis',
        `${state.night}. éjszakáig jutottál · Legyőzött idegenek: ${state.kills}. Tipp: nappal építs több lövegtornyot a kupola köré!`);
    } else if (player.hp <= 0) {
      showEndScreen(game, false, 'Az űrhajós elesett',
        `${state.night}. éjszakáig jutottál · Legyőzött idegenek: ${state.kills}.`);
    }

    // nappal lassan gyógyul
    if (player.hp > 0 && player.hp < 100 && !state.isNight) {
      player.hp = Math.min(100, player.hp + 6 * dt);
    }
  };

  // ---------- Rajzolás ----------

  function drawShadow(x, y, rx, ry, alpha = 0.25) {
    ctx.fillStyle = `rgba(0,0,0,${alpha})`;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawAstronaut(x, y, facing) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(facing, 1);

    drawShadow(0, 26, 16, 5, 0.3);

    // hátizsák
    ctx.fillStyle = '#d8dee6';
    ctx.fillRect(-14, -6, 9, 22);
    // test és öv
    ctx.fillStyle = '#f4f7fa';
    ctx.beginPath();
    ctx.roundRect(-10, -8, 20, 26, 7);
    ctx.fill();
    ctx.fillStyle = '#ff6b4a';
    ctx.fillRect(-10, 4, 20, 4);
    // lábak
    ctx.fillStyle = '#e9eef3';
    ctx.fillRect(-9, 16, 7, 10);
    ctx.fillRect(2, 16, 7, 10);
    // sisak és üveg
    ctx.beginPath();
    ctx.arc(0, -16, 12, 0, Math.PI * 2);
    ctx.fillStyle = '#f4f7fa';
    ctx.fill();
    ctx.fillStyle = '#1d3e5c';
    ctx.beginPath();
    ctx.ellipse(3, -16, 8, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(160,220,255,.7)';
    ctx.beginPath();
    ctx.ellipse(5, -18, 3, 2, 0, 0, Math.PI * 2);
    ctx.fill();
    // fegyver
    ctx.fillStyle = '#3a4a58';
    ctx.fillRect(6, -2, 20, 5);

    ctx.restore();
  }

  function drawRock(rock) {
    ctx.save();
    ctx.translate(rock.x, rock.y);
    drawShadow(0, rock.radius * 0.6, rock.radius * 1.1, rock.radius * 0.35);

    // szabálytalan sokszög
    const corners = 7;
    ctx.beginPath();
    for (let i = 0; i < corners; i++) {
      const angle = i / corners * Math.PI * 2;
      const r = rock.radius * (0.8 + 0.25 * Math.sin(rock.seed + i * 2.3));
      ctx.lineTo(Math.cos(angle) * r, Math.sin(angle) * r * 0.8);
    }
    ctx.closePath();
    ctx.fillStyle = rock.amount ? '#6d7782' : '#4e565e';
    ctx.fill();

    // nyersanyag-kristályok, amíg van mit bányászni
    if (rock.amount) {
      ctx.fillStyle = RESOURCES[rock.type].color;
      for (let i = 0; i < 3; i++) {
        const angle = rock.seed + i * 2;
        const cx = Math.cos(angle) * rock.radius * 0.4;
        const cy = Math.sin(angle) * rock.radius * 0.3;
        ctx.beginPath();
        ctx.moveTo(cx, cy - 6);
        ctx.lineTo(cx + 5, cy + 3);
        ctx.lineTo(cx - 5, cy + 3);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawBase() {
    drawSprite('hb_greenhouse', base.x - 170, base.y - 40, 96);
    drawSprite('hb_rover', base.x + 210, base.y + 150, 70);

    drawShadow(base.x, base.y + 40, 110, 24);
    const domeGradient = ctx.createLinearGradient(base.x - 90, base.y - 80, base.x + 90, base.y + 40);
    domeGradient.addColorStop(0, '#f4f8fb');
    domeGradient.addColorStop(1, '#9fb0c0');
    ctx.fillStyle = domeGradient;
    ctx.beginPath();
    ctx.ellipse(base.x, base.y + 40, 95, 110, 0, Math.PI, 0);
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 3;
    ctx.stroke();

    // ajtó és ablak
    ctx.fillStyle = '#10273b';
    ctx.beginPath();
    ctx.roundRect(base.x - 18, base.y + 6, 36, 34, 6);
    ctx.fill();
    ctx.fillStyle = '#ffd36b';
    ctx.fillRect(base.x - 13, base.y + 11, 26, 12);
  }

  function drawTurret(turret) {
    drawShadow(turret.x, turret.y + 22, 24, 7);
    drawSprite('hb_turret', turret.x, turret.y - 8, 64, Math.cos(turret.angle) < 0);
  }

  function drawAlien(alien) {
    const player = state.player;
    drawShadow(alien.x, alien.y + alien.size * 0.4, alien.size * 0.3, alien.size * 0.09);
    const bob = Math.sin(state.time * 8 + alien.x) * 2;
    drawSprite(alien.isBrute ? 'hb_brute' : 'hb_alien', alien.x, alien.y + bob, alien.size, alien.x > player.x);

    if (alien.hitFlash > 0) {
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(alien.x, alien.y, alien.size * 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    if (alien.isBrute) {
      drawBar(alien.x - 30, alien.y - alien.size / 2 - 6, 60, 5, alien.hp / alien.maxHp, '#9cff6b');
    }
  }

  // Éjszakai sötétség külön vásznon: a fényforrásoknál „kilyukasztjuk”
  const shadeCanvas = document.createElement('canvas');
  shadeCanvas.width = WIDTH;
  shadeCanvas.height = HEIGHT;
  const shade = shadeCanvas.getContext('2d');

  function getDarkness() {
    if (state.isNight) {
      // fokozatosan sötétedik és világosodik
      return Math.min(0.78, (NIGHT_LENGTH - state.phaseTimeLeft) * 0.4, state.phaseTimeLeft * 0.4 + 0.1);
    }
    if (state.phaseTimeLeft < 5) return (5 - state.phaseTimeLeft) / 5 * 0.5;  // alkonyat
    return 0;
  }

  function drawDarkness(camX, camY) {
    const darkness = getDarkness();
    if (darkness <= 0) return;

    shade.globalCompositeOperation = 'source-over';
    shade.clearRect(0, 0, WIDTH, HEIGHT);
    shade.fillStyle = `rgba(6,12,32,${darkness})`;
    shade.fillRect(0, 0, WIDTH, HEIGHT);
    shade.globalCompositeOperation = 'destination-out';

    const lights = [
      [state.player.x, state.player.y, 170],
      [base.x, base.y, 230],
      ...state.turrets.map(turret => [turret.x, turret.y, 110]),
    ];
    for (const [x, y, radius] of lights) {
      const sx = x - camX;
      const sy = y - camY;
      const glow = shade.createRadialGradient(sx, sy, radius * 0.2, sx, sy, radius);
      glow.addColorStop(0, 'rgba(0,0,0,1)');
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      shade.fillStyle = glow;
      shade.beginPath();
      shade.arc(sx, sy, radius, 0, Math.PI * 2);
      shade.fill();
    }
    ctx.drawImage(shadeCanvas, 0, 0);
  }

  function drawHud() {
    const player = state.player;
    const res = state.resources;

    drawBar(20, 20, 180, 12, player.hp / 100, '#6fe08a');
    drawText('Űrhajós', 206, 32, 14);
    drawBar(20, 40, 180, 12, base.hp / base.maxHp, '#6fb6e6');
    drawText('Kupola', 206, 52, 14);

    const phaseText = state.isNight
      ? `${state.night}. éjszaka · ${Math.ceil(state.phaseTimeLeft)} mp`
      : `Nappal · ${Math.ceil(state.phaseTimeLeft)} mp az éjszakáig`;
    drawText(phaseText, WIDTH / 2, 36, 22, state.isNight ? '#ff9a80' : '#ffd36b', 'center');

    drawText(`Regolit ${res.reg}   Fém ${res.fem}   Jég ${res.jeg}`, WIDTH - 20, 32, 16, '#fff', 'right');
    drawText(`Legyőzött: ${state.kills} · Tornyok: ${state.turrets.length}`, WIDTH - 20, 54, 14, '#cfe3f3', 'right');

    for (const button of BUTTONS) {
      ctx.fillStyle = 'rgba(13,31,48,.85)';
      ctx.beginPath();
      ctx.roundRect(button.x, button.y, button.w, button.h, 10);
      ctx.fill();
      ctx.strokeStyle = '#478cbf';
      ctx.lineWidth = 2;
      ctx.stroke();
      drawText(button.label, button.x + button.w / 2, button.y + 28, 15, '#fff', 'center');
    }

    if (state.messageTime > 0) {
      ctx.globalAlpha = Math.min(1, state.messageTime);
      drawText(state.message, WIDTH / 2, HEIGHT - 30, 20, '#fff', 'center');
      ctx.globalAlpha = 1;
    }
  }

  game.draw = () => {
    const player = state.player;
    const [camX, camY] = state.camera;

    // holdfelszín
    const ground = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    ground.addColorStop(0, '#aeb8c2');
    ground.addColorStop(1, '#8f9ba7');
    ctx.fillStyle = ground;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    ctx.save();
    ctx.translate(-camX, -camY);

    for (const crater of craters) {
      ctx.fillStyle = 'rgba(70,80,92,.25)';
      ctx.beginPath();
      ctx.ellipse(crater.x, crater.y, crater.r, crater.r * 0.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.18)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(crater.x, crater.y + 2, crater.r, crater.r * 0.6, 0, 0, Math.PI);
      ctx.stroke();
    }

    drawBase();

    // Lentről felfelé rajzolunk, hogy a lejjebb állók takarják a mögöttük lévőket
    const blinking = player.invincible > 0 && Math.floor(player.invincible * 20) % 2;
    const drawables = [
      ...state.rocks.map(rock => ({ y: rock.y, draw: () => drawRock(rock) })),
      ...state.turrets.map(turret => ({ y: turret.y, draw: () => drawTurret(turret) })),
      ...state.aliens.map(alien => ({ y: alien.y, draw: () => drawAlien(alien) })),
      { y: player.y, draw: () => { if (!blinking) drawAstronaut(player.x, player.y, player.facing); } },
    ].sort((a, b) => a.y - b.y);
    drawables.forEach(item => item.draw());

    for (const shot of state.shots) {
      ctx.strokeStyle = shot.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(shot.x, shot.y);
      ctx.lineTo(shot.x - shot.vx * 0.03, shot.y - shot.vy * 0.03);
      ctx.stroke();
    }

    for (const effect of state.effects) {
      if (effect.blast) {
        ctx.globalAlpha = Math.min(1, effect.time * 3);
        ctx.fillStyle = 'rgba(160,255,120,.5)';
        ctx.beginPath();
        ctx.arc(effect.x, effect.y, effect.blast, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      } else if (effect.dust) {
        ctx.fillStyle = effect.dust;
        ctx.fillRect(effect.x, effect.y, 3, 3);
      }
    }
    ctx.restore();

    drawDarkness(camX, camY);

    // a feliratok a sötétség fölé kerülnek, hogy éjjel is olvashatók legyenek
    ctx.save();
    ctx.translate(-camX, -camY);
    for (const effect of state.effects) {
      if (!effect.text) continue;
      ctx.globalAlpha = Math.min(1, effect.time * 2);
      drawText(effect.text, effect.x, effect.y - (0.8 - effect.time) * 30, 15, effect.color, 'center');
      ctx.globalAlpha = 1;
    }
    ctx.restore();

    drawHud();
  };

  return game;
}
