// Árnyékerdő Túlélői – böngészős mini-demó.
// A Godot-játék egyszerűsített változata: 3 perc túlélés, automatikusan támadó fegyverek,
// szintlépéskor fejlesztés választása, a 2. percben megjelenik a Vörös sárkány.

import {
  WIDTH, HEIGHT, ctx, random, distance, escapeHtml, formatTime,
  drawSprite, drawBar, drawText, showOverlay, hideOverlay, onOverlayClick,
  showEndScreen, getMoveAxis,
} from './engine.js';

const GAME_LENGTH = 180;  // másodperc
const BOSS_TIME = 120;

const HEROES = {
  lovag:  { name: 'Lovag',      sprite: 'ae_hero_lovag',  weapon: 'kard', weaponDesc: 'Körbeforgó kardok', hp: 130, speed: 150 },
  magus:  { name: 'Varázslónő', sprite: 'ae_hero_magus',  weapon: 'tuz',  weaponDesc: 'Tűzgolyó',          hp: 90,  speed: 160 },
  vadasz: { name: 'Vadász',     sprite: 'ae_hero_vadasz', weapon: 'nyil', weaponDesc: 'Átütő nyílvessző',  hp: 100, speed: 175 },
  pap:    { name: 'Pap',        sprite: 'ae_hero_pap',    weapon: 'aura', weaponDesc: 'Szent aura',        hp: 110, speed: 155 },
};

const WEAPON_NAMES = {
  kard: 'Forgó kardok',
  tuz: 'Tűzgolyó',
  nyil: 'Nyílvessző',
  aura: 'Szent aura',
};
const MAX_WEAPON_LEVEL = 5;

const ENEMY_TYPES = {
  gob:  { hp: 10,  speed: 70,  damage: 8,  size: 42,  xp: 1 },
  ork:  { hp: 34,  speed: 55,  damage: 14, size: 62,  xp: 3 },
  bat:  { hp: 5,   speed: 120, damage: 5,  size: 22,  xp: 1 },
  drag: { hp: 900, speed: 58,  damage: 25, size: 150, xp: 40 },
};

export function createForestGame() {
  const game = { halted: true, over: false };

  const state = {
    hero: null,
    time: 0,
    kills: 0,
    level: 1,
    xp: 0,
    xpNeeded: 5,
    player: { x: 0, y: 0, hp: 100, maxHp: 100, speed: 150, invincible: 0, facing: 1 },
    weapons: {},        // fegyver kulcsa -> szint
    cooldowns: {},
    damageMultiplier: 1,
    magnetRange: 90,
    enemies: [],
    shots: [],
    gems: [],
    effects: [],
    blades: [],
    bladeAngle: 0,
    spawnTimer: 0,
    bossSpawned: false,
    upgradeChoices: null,
  };

  document.getElementById('game-title').textContent = 'Árnyékerdő Túlélői – böngészős demó';
  document.getElementById('game-hint').textContent =
    'Mozgás: WASD / nyilak · Érintés: húzd az ujjad · A fegyverek maguktól támadnak · P: szünet';

  showHeroSelect();

  // ---------- Menük ----------

  function showHeroSelect() {
    const buttons = Object.entries(HEROES).map(([key, hero], i) => `
      <button class="choice" data-hero="${key}">
        <img src="img/${hero.sprite}.svg" alt="">
        ${hero.name}
        <small>${i + 1} · ${hero.weaponDesc}</small>
      </button>`).join('');

    showOverlay(`
      <h4>Válassz hőst!</h4>
      <p>Élj túl 3 percet a szörnyhullámok között! A 2. percben megérkezik a Vörös sárkány.</p>
      <div class="choices">${buttons}</div>
      <div class="controls-help"><kbd>WASD</kbd> mozgás · fegyverek automatikusan · szintlépéskor válassz fejlesztést</div>`);

    onOverlayClick('[data-hero]', button => pickHero(button.dataset.hero));
  }

  function pickHero(key) {
    const hero = HEROES[key];
    state.hero = hero;
    state.player.hp = hero.hp;
    state.player.maxHp = hero.hp;
    state.player.speed = hero.speed;
    state.weapons[hero.weapon] = 1;
    game.halted = false;
    hideOverlay();
  }

  function levelUp() {
    state.level++;
    state.xp -= state.xpNeeded;
    state.xpNeeded = Math.round(state.xpNeeded * 1.35 + 2);

    const options = [];
    for (const weapon in WEAPON_NAMES) {
      const level = state.weapons[weapon] || 0;
      if (level < MAX_WEAPON_LEVEL) {
        const label = level
          ? `${WEAPON_NAMES[weapon]} ${level + 1}. szint`
          : `Új fegyver: ${WEAPON_NAMES[weapon]}`;
        options.push({ key: weapon, label });
      }
    }
    options.push(
      { key: 'damage', label: 'Sárkányvér: +15% sebzés' },
      { key: 'hp', label: 'Mitril páncél: +25 max életerő, gyógyulás' },
      { key: 'speed', label: 'Szélcsizma: +12% sebesség' },
      { key: 'magnet', label: 'Mágneskő: nagyobb gyűjtési kör' },
    );

    // 3 véletlen ajánlat
    options.sort(() => Math.random() - 0.5);
    state.upgradeChoices = options.slice(0, 3);
    game.halted = true;

    const buttons = state.upgradeChoices.map((option, i) => `
      <button class="choice" data-choice="${i}">${escapeHtml(option.label)}<small>${i + 1}</small></button>`).join('');

    showOverlay(`
      <h4>Szintlépés! (${state.level}. szint)</h4>
      <p>Válassz egy fejlesztést:</p>
      <div class="choices">${buttons}</div>`);

    onOverlayClick('[data-choice]', button => chooseUpgrade(Number(button.dataset.choice)));
  }

  function chooseUpgrade(index) {
    const option = state.upgradeChoices[index];
    state.upgradeChoices = null;
    const player = state.player;

    if (WEAPON_NAMES[option.key]) {
      state.weapons[option.key] = (state.weapons[option.key] || 0) + 1;
    } else if (option.key === 'damage') {
      state.damageMultiplier *= 1.15;
    } else if (option.key === 'hp') {
      player.maxHp += 25;
      player.hp = player.maxHp;
    } else if (option.key === 'speed') {
      player.speed *= 1.12;
    } else {
      state.magnetRange *= 1.35;
    }

    game.halted = false;
    hideOverlay();
  }

  // Gyorsbillentyűk: 1–4 hősválasztás, 1–3 fejlesztés
  game.onKey = key => {
    if (game.halted && !state.hero && ['1', '2', '3', '4'].includes(key)) {
      pickHero(Object.keys(HEROES)[Number(key) - 1]);
    }
    if (state.upgradeChoices && ['1', '2', '3'].includes(key)) {
      chooseUpgrade(Number(key) - 1);
    }
  };

  // ---------- Ellenségek ----------

  function spawnEnemy(type) {
    const stats = ENEMY_TYPES[type];
    const angle = random(0, Math.PI * 2);
    const radius = 600;
    // Az idő múlásával erősödnek (a sárkány kivétel)
    const scale = type === 'drag' ? 1 : 1 + state.time / 90;

    state.enemies.push({
      type,
      x: state.player.x + Math.cos(angle) * radius,
      y: state.player.y + Math.sin(angle) * radius * 0.7,
      hp: stats.hp * scale,
      maxHp: stats.hp * scale,
      speed: stats.speed,
      damage: stats.damage,
      size: stats.size,
      xp: stats.xp,
      hitFlash: 0,
    });
  }

  function findNearestEnemy(maxRange) {
    let nearest = null;
    let best = maxRange;
    for (const enemy of state.enemies) {
      const d = distance(enemy, state.player);
      if (d < best) {
        best = d;
        nearest = enemy;
      }
    }
    return nearest;
  }

  function damageEnemy(enemy, amount) {
    const dealt = amount * state.damageMultiplier;
    enemy.hp -= dealt;
    enemy.hitFlash = 0.12;
    state.effects.push({ x: enemy.x, y: enemy.y - enemy.size / 2, time: 0.6, number: Math.round(dealt) });
  }

  // ---------- Fegyverek ----------

  function updateWeapons(dt) {
    const player = state.player;

    for (const weapon in state.weapons) {
      const level = state.weapons[weapon];
      state.cooldowns[weapon] = (state.cooldowns[weapon] || 0) - dt;
      if (state.cooldowns[weapon] > 0) continue;

      if (weapon === 'tuz') {
        const target = findNearestEnemy(420);
        if (!target) continue;
        state.cooldowns[weapon] = Math.max(0.35, 1.1 - level * 0.15);
        const count = level >= 3 ? 2 : 1;
        for (let i = 0; i < count; i++) {
          const angle = Math.atan2(target.y - player.y, target.x - player.x) + (i ? 0.25 : 0);
          state.shots.push({
            kind: 'fire', x: player.x, y: player.y,
            vx: Math.cos(angle) * 330, vy: Math.sin(angle) * 330,
            time: 1.4, damage: 12 + level * 4, radius: 8, blastRadius: 50 + level * 8,
          });
        }
      }

      if (weapon === 'nyil') {
        const target = findNearestEnemy(500);
        if (!target) continue;
        state.cooldowns[weapon] = Math.max(0.25, 0.8 - level * 0.1);
        const baseAngle = Math.atan2(target.y - player.y, target.x - player.x);
        const count = Math.ceil(level / 2);
        for (let i = 0; i < count; i++) {
          const angle = baseAngle + (i - (count - 1) / 2) * 0.18;  // legyezőben
          state.shots.push({
            kind: 'arrow', x: player.x, y: player.y,
            vx: Math.cos(angle) * 520, vy: Math.sin(angle) * 520,
            time: 1, damage: 8 + level * 3, radius: 6, pierce: 1 + level, alreadyHit: new Set(),
          });
        }
      }

      if (weapon === 'aura') {
        state.cooldowns[weapon] = 0.5;
        const radius = 70 + level * 14;
        for (const enemy of state.enemies) {
          if (distance(enemy, player) < radius + enemy.size / 3) damageEnemy(enemy, 3 + level * 2);
        }
      }
    }

    // A forgó kardok folyamatosan körbejárnak, nincs töltési idejük
    state.blades = [];
    if (state.weapons.kard) {
      const level = state.weapons.kard;
      const count = 1 + level;
      const radius = 70 + level * 6;
      state.bladeAngle += dt * (2.6 + level * 0.3);

      for (let i = 0; i < count; i++) {
        const angle = state.bladeAngle + i * Math.PI * 2 / count;
        state.blades.push({ x: player.x + Math.cos(angle) * radius, y: player.y + Math.sin(angle) * radius, angle });
      }
      for (const blade of state.blades) {
        for (const enemy of state.enemies) {
          if (enemy.hitFlash <= 0 && distance(blade, enemy) < enemy.size / 2.5 + 12) damageEnemy(enemy, 6 + level * 3);
        }
      }
    }
  }

  function updateShots(dt) {
    for (const shot of state.shots) {
      shot.x += shot.vx * dt;
      shot.y += shot.vy * dt;
      shot.time -= dt;

      for (const enemy of state.enemies) {
        if (enemy.hp <= 0 || shot.time <= 0) continue;
        if (distance(shot, enemy) >= enemy.size / 2.5 + shot.radius) continue;

        if (shot.kind === 'fire') {
          // A tűzgolyó becsapódáskor felrobban és területre sebez
          for (const other of state.enemies) {
            if (distance(other, shot) < shot.blastRadius) damageEnemy(other, shot.damage);
          }
          state.effects.push({ x: shot.x, y: shot.y, time: 0.35, blast: shot.blastRadius });
          shot.time = 0;
        } else if (!shot.alreadyHit.has(enemy)) {
          // A nyíl átüt több ellenségen is
          shot.alreadyHit.add(enemy);
          damageEnemy(enemy, shot.damage);
          if (--shot.pierce <= 0) shot.time = 0;
        }
      }
    }
    state.shots = state.shots.filter(shot => shot.time > 0);
  }

  // ---------- Frissítés ----------

  game.update = dt => {
    const player = state.player;
    state.time += dt;

    // Mozgás
    const [ax, ay] = getMoveAxis();
    player.x += ax * player.speed * dt;
    player.y += ay * player.speed * dt;
    if (ax) player.facing = ax < 0 ? -1 : 1;
    player.invincible -= dt;

    // Új ellenségek – egyre sűrűbben
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      state.spawnTimer = Math.max(0.12, 0.9 - state.time / 200);
      let type = 'gob';
      if (state.time > 45 && Math.random() < 0.3) type = 'ork';
      else if (state.time > 20 && Math.random() < 0.25) type = 'bat';
      spawnEnemy(type);
      if (state.time > 90 && Math.random() < 0.4) spawnEnemy('gob');
    }

    if (state.time >= BOSS_TIME && !state.bossSpawned) {
      state.bossSpawned = true;
      spawnEnemy('drag');
      state.effects.push({ x: player.x, y: player.y - 80, time: 2.5, message: 'A Vörös sárkány megérkezett!' });
    }

    updateWeapons(dt);
    updateShots(dt);

    // Ellenségek: a játékos felé mennek, érintésre sebeznek
    for (const enemy of state.enemies) {
      enemy.hitFlash -= dt;
      const d = distance(enemy, player) || 1;
      enemy.x += (player.x - enemy.x) / d * enemy.speed * dt;
      enemy.y += (player.y - enemy.y) / d * enemy.speed * dt;

      if (d < enemy.size / 2.6 + 16 && player.invincible <= 0) {
        player.hp -= enemy.damage;
        player.invincible = 0.5;
      }

      if (enemy.hp <= 0) {
        state.kills++;
        state.gems.push({ x: enemy.x, y: enemy.y, value: enemy.xp });
        if (enemy.type === 'drag') {
          state.effects.push({ x: enemy.x, y: enemy.y - 90, time: 2.5, message: 'Sárkány legyőzve!' });
          for (let i = 0; i < 12; i++) {
            state.gems.push({ x: enemy.x + random(-60, 60), y: enemy.y + random(-60, 60), value: 3 });
          }
        }
      }
    }
    state.enemies = state.enemies.filter(enemy => enemy.hp > 0);

    // Tapasztalat-kristályok: a mágnes behúzza őket
    for (const gem of state.gems) {
      const d = distance(gem, player);
      if (d < state.magnetRange) {
        gem.x += (player.x - gem.x) / d * 380 * dt;
        gem.y += (player.y - gem.y) / d * 380 * dt;
      }
      if (d < 18) {
        state.xp += gem.value;
        gem.value = 0;
      }
    }
    state.gems = state.gems.filter(gem => gem.value > 0);

    state.effects.forEach(effect => { effect.time -= dt; });
    state.effects = state.effects.filter(effect => effect.time > 0);

    if (state.xp >= state.xpNeeded) levelUp();

    if (player.hp <= 0) {
      showEndScreen(game, false, 'Elestél az Árnyékerdőben',
        `Kibírtad: ${formatTime(state.time)} · Legyőzött szörnyek: ${state.kills} · Szint: ${state.level}`);
    } else if (state.time >= GAME_LENGTH) {
      showEndScreen(game, true, 'Túlélted az Árnyékerdőt!',
        `Legyőzött szörnyek: ${state.kills} · Szint: ${state.level}. A teljes játékban 10 percig tart a túlélés, és az Árnyéksárkány vár a végén.`);
    }
  };

  // ---------- Rajzolás ----------

  // Véletlenszerűnek tűnő, de helyhez kötött díszítés (bokor, fa, virág) a végtelen talajon
  function drawGround(camX, camY) {
    ctx.fillStyle = '#1d3a24';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    const cell = 80;
    const startX = Math.floor(camX / cell);
    const startY = Math.floor(camY / cell);

    for (let i = startX - 1; i < startX + 14; i++) {
      for (let j = startY - 1; j < startY + 9; j++) {
        const hash = Math.abs(Math.sin(i * 12.9898 + j * 78.233) * 43758.5) % 1;
        const x = i * cell - camX + hash * 60;
        const y = j * cell - camY + ((hash * 7) % 1) * 60;

        if (hash < 0.2) {
          ctx.fillStyle = '#284d2f';
          ctx.beginPath();
          ctx.ellipse(x, y, 24, 10, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (hash < 0.27) {
          ctx.fillStyle = '#153020';
          ctx.beginPath();
          ctx.moveTo(x, y - 34);
          ctx.lineTo(x + 16, y + 6);
          ctx.lineTo(x - 16, y + 6);
          ctx.fill();
          ctx.fillStyle = '#3b2a1b';
          ctx.fillRect(x - 3, y + 6, 6, 8);
        } else if (hash < 0.3) {
          ctx.fillStyle = '#d9b450';
          ctx.beginPath();
          ctx.arc(x, y, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  function drawShadow(x, y, rx, ry) {
    ctx.fillStyle = 'rgba(0,0,0,.3)';
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawBat(enemy) {
    const flap = Math.sin(state.time * 20 + enemy.x) * 6;
    const { x, y } = enemy;
    ctx.fillStyle = '#4a2d6b';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x - 14, y - 10 - flap, x - 20, y + 2);
    ctx.quadraticCurveTo(x - 8, y - 2, x, y + 4);
    ctx.quadraticCurveTo(x + 8, y - 2, x + 20, y + 2);
    ctx.quadraticCurveTo(x + 14, y - 10 - flap, x, y);
    ctx.fill();
    ctx.fillStyle = '#ff5a5a';
    ctx.fillRect(x - 4, y - 2, 2, 2);
    ctx.fillRect(x + 2, y - 2, 2, 2);
  }

  function drawEnemy(enemy) {
    const player = state.player;
    drawShadow(enemy.x, enemy.y + enemy.size * 0.38, enemy.size * 0.35, enemy.size * 0.1);

    if (enemy.type === 'bat') {
      drawBat(enemy);
    } else {
      // Az ork a goblin sprite átszínezve
      if (enemy.type === 'ork') ctx.filter = 'hue-rotate(60deg) saturate(1.3)';
      const sprite = enemy.type === 'drag' ? 'ae_dragon_red' : 'ae_goblin';
      drawSprite(sprite, enemy.x, enemy.y, enemy.size, enemy.x > player.x);
      ctx.filter = 'none';
    }

    if (enemy.hitFlash > 0) {
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(enemy.x, enemy.y, enemy.size / 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    if (enemy.type === 'drag') {
      drawBar(enemy.x - 60, enemy.y - enemy.size / 2 - 10, 120, 7, enemy.hp / enemy.maxHp, '#ff5a3c');
    }
  }

  function drawPlayer() {
    const player = state.player;
    // Sebződés után villog
    const blinking = player.invincible > 0 && Math.floor(player.invincible * 20) % 2;
    if (blinking) return;
    drawShadow(player.x, player.y + 26, 18, 6);
    drawSprite(state.hero ? state.hero.sprite : 'ae_hero_lovag', player.x, player.y, 64, player.facing < 0);
  }

  function drawBlade(blade) {
    ctx.save();
    ctx.translate(blade.x, blade.y);
    ctx.rotate(blade.angle + Math.PI / 2);
    ctx.fillStyle = '#dfe6ec';
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.lineTo(5, 6);
    ctx.lineTo(-5, 6);
    ctx.fill();
    ctx.fillStyle = '#d9b450';
    ctx.fillRect(-8, 6, 16, 3);
    ctx.fillStyle = '#5a3b1f';
    ctx.fillRect(-2, 9, 4, 8);
    ctx.restore();
  }

  function drawShot(shot) {
    if (shot.kind === 'fire') {
      const glow = ctx.createRadialGradient(shot.x, shot.y, 1, shot.x, shot.y, 14);
      glow.addColorStop(0, '#fff6c0');
      glow.addColorStop(0.5, '#ff8a2a');
      glow.addColorStop(1, 'rgba(255,60,0,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(shot.x, shot.y, 14, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    // nyílvessző
    ctx.save();
    ctx.translate(shot.x, shot.y);
    ctx.rotate(Math.atan2(shot.vy, shot.vx));
    ctx.fillStyle = '#e8d7b0';
    ctx.fillRect(-14, -1.5, 22, 3);
    ctx.fillStyle = '#cfd8e0';
    ctx.beginPath();
    ctx.moveTo(12, 0);
    ctx.lineTo(6, -4);
    ctx.lineTo(6, 4);
    ctx.fill();
    ctx.restore();
  }

  function drawEffect(effect) {
    const player = state.player;
    if (effect.blast) {
      ctx.globalAlpha = effect.time / 0.35;
      ctx.fillStyle = 'rgba(255,140,40,.45)';
      ctx.beginPath();
      ctx.arc(effect.x, effect.y, effect.blast * (1 - effect.time / 0.35 * 0.5), 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    } else if (effect.number !== undefined) {
      // lebegő sebzésszám
      ctx.globalAlpha = Math.min(1, effect.time * 2);
      drawText(String(effect.number), effect.x, effect.y - (0.6 - effect.time) * 30, 15, '#ffe9a8', 'center');
      ctx.globalAlpha = 1;
    } else {
      drawText(effect.message, player.x, player.y - 90, 24, '#ffd36b', 'center');
    }
  }

  function drawHud() {
    const player = state.player;

    // sötétedő szélek
    const vignette = ctx.createRadialGradient(WIDTH / 2, HEIGHT / 2, HEIGHT * 0.35, WIDTH / 2, HEIGHT / 2, HEIGHT * 0.9);
    vignette.addColorStop(0, 'rgba(10,5,25,0)');
    vignette.addColorStop(1, 'rgba(10,5,25,.6)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    drawBar(0, 0, WIDTH, 8, state.xp / state.xpNeeded, '#5fe08a', 'rgba(0,0,0,.6)');
    drawBar(20, 22, 200, 14, player.hp / player.maxHp, '#e2483a');
    drawText(`${Math.max(0, Math.ceil(player.hp))}/${player.maxHp}`, 226, 35, 15);
    drawText(`${formatTime(state.time)} / ${formatTime(GAME_LENGTH)}`, WIDTH / 2, 40, 26, '#fff', 'center');
    drawText(`${state.level}. szint · ${state.kills} legyőzött`, WIDTH - 20, 36, 16, '#ffd36b', 'right');

    const weaponList = Object.entries(state.weapons)
      .map(([weapon, level]) => `${WEAPON_NAMES[weapon]} ${level}`)
      .join('  ·  ');
    drawText(weaponList, 20, HEIGHT - 18, 14, '#cfe3f3');
  }

  game.draw = () => {
    const player = state.player;
    const camX = player.x - WIDTH / 2;
    const camY = player.y - HEIGHT / 2;

    drawGround(camX, camY);

    ctx.save();
    ctx.translate(-camX, -camY);

    // szent aura
    if (state.weapons.aura) {
      const radius = 70 + state.weapons.aura * 14;
      const glow = ctx.createRadialGradient(player.x, player.y, radius * 0.3, player.x, player.y, radius);
      glow.addColorStop(0, 'rgba(255,230,140,0)');
      glow.addColorStop(1, 'rgba(255,230,140,.28)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(player.x, player.y, radius, 0, Math.PI * 2);
      ctx.fill();
    }

    // tapasztalat-kristályok
    for (const gem of state.gems) {
      ctx.fillStyle = gem.value > 2 ? '#6fb6e6' : '#5fe08a';
      ctx.beginPath();
      ctx.moveTo(gem.x, gem.y - 7);
      ctx.lineTo(gem.x + 5, gem.y);
      ctx.lineTo(gem.x, gem.y + 7);
      ctx.lineTo(gem.x - 5, gem.y);
      ctx.fill();
    }

    // Lentről felfelé rajzolunk, hogy a lejjebb állók takarják a mögöttük lévőket
    const drawables = [
      ...state.enemies.map(enemy => ({ y: enemy.y, draw: () => drawEnemy(enemy) })),
      { y: player.y, draw: drawPlayer },
    ].sort((a, b) => a.y - b.y);
    drawables.forEach(item => item.draw());

    state.blades.forEach(drawBlade);
    state.shots.forEach(drawShot);
    state.effects.forEach(drawEffect);

    ctx.restore();
    drawHud();
  };

  return game;
}
