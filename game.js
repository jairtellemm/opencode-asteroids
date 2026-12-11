'use strict';

const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const W = 800;
const H = 600;

// ── Input ─────────────────────────────────────────────────────────────────────
const keys = {};
const justPressed = {};

window.addEventListener('keydown', e => {
  justPressed[e.code] = !keys[e.code];
  keys[e.code] = true;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code))
    e.preventDefault();
});
window.addEventListener('keyup', e => { keys[e.code] = false; });

function pressed(code) {
  const val = justPressed[code];
  justPressed[code] = false;
  return val;
}

// ── Utils ─────────────────────────────────────────────────────────────────────
const wrap  = (v, max) => ((v % max) + max) % max;
const dist  = (a, b)   => Math.hypot(a.x - b.x, a.y - b.y);
const rand  = (min, max) => min + Math.random() * (max - min);
const randInt = (min, max) => Math.floor(rand(min, max + 1));

// ── Bullet ────────────────────────────────────────────────────────────────────
class Bullet {
  constructor(x, y, angle, color = '#fff') {
    this.x = x;
    this.y = y;
    const SPEED = 520;
    this.vx = Math.cos(angle) * SPEED;
    this.vy = Math.sin(angle) * SPEED;
    this.ttl  = 1.1;
    this.radius = 2;
    this.color = color;
    this.dead = false;
  }

  update(dt) {
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  draw() {
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ── Asteroid ──────────────────────────────────────────────────────────────────
const RADII  = [0, 16, 30, 50];   // por tamaño 1, 2, 3
const SPEEDS = [0, 85, 55, 32];   // velocidad base por tamaño
const POINTS = [0, 100, 50, 20];  // puntos por tamaño
const SAFE_DIST = 130;            // distancia mínima de spawn respecto a la nave

class Asteroid {
  constructor(x, y, size = 3) {
    this.x    = x;
    this.y    = y;
    this.size = size;
    this.radius = RADII[size];
    this.points = POINTS[size];
    this.dead = false;

    const angle = rand(0, Math.PI * 2);
    const speed = SPEEDS[size] + rand(-15, 15);
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.rotSpeed = rand(-1.2, 1.2);
    this.rot = rand(0, Math.PI * 2);

    // Polígono irregular
    const n = randInt(8, 13);
    this.verts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const r = this.radius * rand(0.6, 1.0);
      this.verts.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
  }

  update(dt) {
    this.x   = wrap(this.x + this.vx * dt, W);
    this.y   = wrap(this.y + this.vy * dt, H);
    this.rot += this.rotSpeed * dt;
  }

  split() {
    if (this.size <= 1) return [];
    return [
      new Asteroid(this.x, this.y, this.size - 1),
      new Asteroid(this.x, this.y, this.size - 1),
    ];
  }

  draw() {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rot);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth   = 1.5;
    ctx.lineJoin    = 'round';
    ctx.beginPath();
    ctx.moveTo(this.verts[0][0], this.verts[0][1]);
    for (let i = 1; i < this.verts.length; i++)
      ctx.lineTo(this.verts[i][0], this.verts[i][1]);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }
}

// ── Estrella Fugaz (asteroide especial) ──────────────────────────────────────
const STAR_SPEED = 240;  // px/s (vs. 85 del asteroide pequeño)
const STAR_TTL   = 7;    // segundos antes de desvanecerse

class ShootingStar extends Asteroid {
  constructor(x, y) {
    super(x, y, 1);
    this.points = 150;

    const angle = rand(0, Math.PI * 2);
    this.vx = Math.cos(angle) * STAR_SPEED;
    this.vy = Math.sin(angle) * STAR_SPEED;
    this.rotSpeed = rand(-4, 4);

    this.ttl = STAR_TTL;
    this.expired = false;
    this.trail = [];
  }

  update(dt) {
    super.update(dt);

    // Estela de cometa; se reinicia si el wrap toroidal produce un salto grande
    const last = this.trail[this.trail.length - 1];
    if (!last || Math.hypot(this.x - last.x, this.y - last.y) < 100) {
      this.trail.push({ x: this.x, y: this.y });
      if (this.trail.length > 14) this.trail.shift();
    } else {
      this.trail = [{ x: this.x, y: this.y }];
    }

    this.ttl -= dt;
    if (this.ttl <= 0) {
      this.dead = true;
      this.expired = true;
    }
  }

  draw() {
    if (this.dead) return;
    // Parpadeo en el último segundo y medio
    if (this.ttl < 1.5 && Math.floor(this.ttl * 10) % 2 === 0) return;

    // Estela
    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 1; i < this.trail.length; i++) {
      const p0 = this.trail[i - 1];
      const p1 = this.trail[i];
      const t  = i / this.trail.length;
      ctx.strokeStyle = `rgba(255, 190, 70, ${(t * 0.45).toFixed(3)})`;
      ctx.lineWidth   = 1 + t * 3;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();
    }
    ctx.restore();

    // Núcleo dorado con brillo
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rot);
    ctx.shadowColor = '#ffb347';
    ctx.shadowBlur  = 14;
    ctx.strokeStyle = '#ffd36b';
    ctx.lineWidth   = 1.8;
    ctx.lineJoin    = 'round';
    ctx.beginPath();
    ctx.moveTo(this.verts[0][0], this.verts[0][1]);
    for (let i = 1; i < this.verts.length; i++)
      ctx.lineTo(this.verts[i][0], this.verts[i][1]);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }
}

// ── Ship ──────────────────────────────────────────────────────────────────────
class Ship {
  constructor() { this.reset(); }

  reset() {
    this.x      = W / 2;
    this.y      = H / 2;
    this.angle  = -Math.PI / 2;
    this.vx     = 0;
    this.vy     = 0;
    this.radius = 12;
    this.thrusting     = false;
    this.invincible    = 3;
    this.shootCooldown = 0;
    this.dead          = false;
    this.speedBoost    = 0;
    this.tripleShot    = 0;
    this.shield        = 0;
    this.trail         = [];
    this._trailTimer   = 0;
  }

  update(dt) {
    if (this.dead) return;
    if (this.invincible    > 0) this.invincible    -= dt;
    if (this.shootCooldown > 0) this.shootCooldown -= dt;
    if (this.speedBoost    > 0) this.speedBoost    -= dt;
    if (this.tripleShot    > 0) this.tripleShot    -= dt;
    if (this.shield        > 0) this.shield        -= dt;

    const ROT   = 3.5;   // rad/s
    const THRUST = this.speedBoost > 0 ? 520 : 260;  // px/s² (doble con power-up)
    const DRAG   = 0.987;

    if (keys['ArrowLeft'])  this.angle -= ROT * dt;
    if (keys['ArrowRight']) this.angle += ROT * dt;

    this.thrusting = !!keys['ArrowUp'];
    if (this.thrusting) {
      this.vx += Math.cos(this.angle) * THRUST * dt;
      this.vy += Math.sin(this.angle) * THRUST * dt;
    }

    this.vx *= DRAG;
    this.vy *= DRAG;
    this.x = wrap(this.x + this.vx * dt, W);
    this.y = wrap(this.y + this.vy * dt, H);

    // Estela/ghost para el efecto de velocidad (evita saltos por wrap toroidal)
    const boosting = this.speedBoost > 0 && !this.dead;
    if (boosting) {
      this._trailTimer -= dt;
      if (this._trailTimer <= 0) {
        const last = this.trail[this.trail.length - 1];
        if (!last || Math.hypot(this.x - last.x, this.y - last.y) < 120) {
          this.trail.push({ x: this.x, y: this.y, angle: this.angle });
          if (this.trail.length > 8) this.trail.shift();
        } else {
          this.trail = [];
        }
        this._trailTimer = 0.03;
      }
    } else {
      this.trail = [];
      this._trailTimer = 0;
    }
  }

  tryShoot() {
    if (this.shootCooldown > 0 || this.dead) return [];
    this.shootCooldown = 0.2;
    const NOSE = 21;
    const ox = this.x + Math.cos(this.angle) * NOSE;
    const oy = this.y + Math.sin(this.angle) * NOSE;

    if (this.tripleShot > 0) {
      const SPACING = 9;
      const px = -Math.sin(this.angle);   // perpendicular al rumbo
      const py =  Math.cos(this.angle);
      return [-SPACING, 0, SPACING].map(off =>
        new Bullet(ox + px * off, oy + py * off, this.angle, '#ff9fe0')
      );
    }

    return [new Bullet(ox, oy, this.angle)];
  }

  drawTrail() {
    if (this.dead || this.speedBoost <= 0 || this.trail.length === 0) return;
    if (this.invincible > 0 && Math.floor(this.invincible * 8) % 2 === 0) return;
    const skin = getSkin();

    for (let i = 0; i < this.trail.length; i++) {
      const t = this.trail[i];
      const alpha = ((i + 1) / this.trail.length) * 0.28;
      ctx.save();
      ctx.translate(t.x, t.y);
      ctx.rotate(t.angle);
      ctx.strokeStyle = `${skin.trailColor}${alpha.toFixed(3)})`;
      ctx.lineWidth = 1.5;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(20, 0);
      ctx.lineTo(-12, -9);
      ctx.lineTo(-7, 0);
      ctx.lineTo(-12, 9);
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    }
  }

  draw() {
    if (this.dead) return;
    // Parpadeo durante invencibilidad de reaparición
    if (this.invincible > 0 && Math.floor(this.invincible * 8) % 2 === 0) return;

    const boosting = this.speedBoost > 0;
    const skin = getSkin();
    ctx.save();
    ctx.translate(this.x, this.y);

    // Burbuja de escudo
    if (this.shield > 0) {
      const blink = this.shield < 1.5 && Math.floor(this.shield * 10) % 2 === 0;
      if (!blink) {
        const pulse = 1 + Math.sin(Date.now() * 0.008) * 0.06;
        ctx.strokeStyle = 'rgba(125, 255, 154, 0.9)';
        ctx.lineWidth = 1.8;
        ctx.shadowColor = '#7dff9a';
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(0, 0, this.radius + 7, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = `rgba(125, 255, 154, ${(0.25 + pulse * 0.1).toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.shadowBlur = 0;
        ctx.beginPath();
        ctx.arc(0, 0, this.radius + 10 * pulse, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    ctx.rotate(this.angle);
    ctx.strokeStyle = boosting ? skin.strokeBoost : skin.stroke;
    ctx.lineWidth   = skin.lineWidth ?? 1.5;
    ctx.lineJoin    = 'round';
    if (boosting) {
      ctx.shadowColor = skin.shadowColorBoost ?? '#7fdcff';
      ctx.shadowBlur = skin.shadowBlurBoost ?? 14;
    }

    // Silueta clásica: triángulo con muesca trasera
    ctx.beginPath();
    ctx.moveTo( 20,  0);   // nariz
    ctx.lineTo(-12, -9);   // ala izquierda
    ctx.lineTo( -7,  0);   // muesca trasera
    ctx.lineTo(-12,  9);   // ala derecha
    ctx.closePath();
    ctx.stroke();

    // Llama del propulsor
    if (this.thrusting && Math.random() > 0.35) {
      ctx.beginPath();
      ctx.moveTo(-8, -4);
      ctx.lineTo(-8 - rand(boosting ? 12 : 6, boosting ? 24 : 14), 0);
      ctx.lineTo(-8,  4);
      ctx.strokeStyle = boosting ? skin.thrustBoost : skin.thrustNormal;
      ctx.stroke();
    }

    ctx.shadowBlur = 0;
    ctx.restore();
  }
}

// ── Partículas (explosión) ────────────────────────────────────────────────────
class Particle {
  constructor(x, y) {
    this.x  = x;
    this.y  = y;
    const angle = rand(0, Math.PI * 2);
    const speed = rand(30, 130);
    this.vx   = Math.cos(angle) * speed;
    this.vy   = Math.sin(angle) * speed;
    this.life = rand(0.4, 1.1);
    this.ttl  = this.life;
    this.dead = false;
  }

  update(dt) {
    this.x  += this.vx * dt;
    this.y  += this.vy * dt;
    this.ttl -= dt;
    if (this.ttl <= 0) this.dead = true;
  }

  draw() {
    const alpha = this.ttl / this.life;
    ctx.strokeStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(this.x, this.y);
    ctx.lineTo(this.x - this.vx * 0.05, this.y - this.vy * 0.05);
    ctx.stroke();
  }
}

// ── Power-up ──────────────────────────────────────────────────────────────────
const POWERUP_TYPES = {
  speed:  { label: 'V', color: '#7fdcff', glow: '#7fdcff', text: '#c8f4ff' },
  triple: { label: 'T', color: '#ff7fd4', glow: '#ff7fd4', text: '#ffd0f0' },
  shield: { label: 'E', color: '#7dff9a', glow: '#7dff9a', text: '#d6ffe0' },
};

class PowerUp {
  constructor(x, y, type = 'speed') {
    this.x = x;
    this.y = y;
    this.type = type;
    this.radius = 14;
    this.ttl = 10;
    this.dead = false;
    this.bob = rand(0, Math.PI * 2);
  }

  update(dt) {
    this.ttl -= dt;
    this.bob += dt * 3;
    if (this.ttl <= 0) this.dead = true;
  }

  draw() {
    if (this.ttl < 2 && Math.floor(this.ttl * 10) % 2 === 0) return;
    const cfg = POWERUP_TYPES[this.type] || POWERUP_TYPES.speed;
    ctx.save();
    ctx.translate(this.x, this.y);
    const pulse = 1 + Math.sin(this.bob) * 0.08;
    ctx.scale(pulse, pulse);
    ctx.shadowColor = cfg.glow;
    ctx.shadowBlur = 10;
    ctx.strokeStyle = cfg.color;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = cfg.text;
    ctx.font = 'bold 15px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(cfg.label, 0, 1);
    ctx.restore();
  }
}

// ── Skins de la nave ─────────────────────────────────────────────────────────
const SHIP_SKINS = [
  {
    name: 'Clasica',
    stroke: '#fff',
    strokeBoost: '#d8f7ff',
    thrustNormal: 'rgba(255,130,0,0.85)',
    thrustBoost: 'rgba(120,220,255,0.95)',
    trailColor: 'rgba(120,220,255,',
    shadowColorBoost: '#7fdcff',
    shadowBlurBoost: 14,
    lineWidth: 1.5,
  },
  {
    name: 'Neon',
    stroke: '#7df9ff',
    strokeBoost: '#b8fff8',
    thrustNormal: 'rgba(255,90,200,0.85)',
    thrustBoost: 'rgba(125,249,255,0.95)',
    trailColor: 'rgba(125,249,255,',
    shadowColorBoost: '#7df9ff',
    shadowBlurBoost: 18,
    lineWidth: 1.6,
  },
  {
    name: 'Matrix',
    stroke: '#6dff6d',
    strokeBoost: '#b7ffb7',
    thrustNormal: 'rgba(120,255,140,0.85)',
    thrustBoost: 'rgba(180,255,180,0.95)',
    trailColor: 'rgba(120,255,140,',
    shadowColorBoost: '#6dff6d',
    shadowBlurBoost: 14,
    lineWidth: 1.5,
  },
  {
    name: 'Ambar',
    stroke: '#ffd36b',
    strokeBoost: '#fff0a8',
    thrustNormal: 'rgba(255,160,60,0.85)',
    thrustBoost: 'rgba(255,211,107,0.95)',
    trailColor: 'rgba(255,179,71,',
    shadowColorBoost: '#ffb347',
    shadowBlurBoost: 16,
    lineWidth: 1.7,
  },
  {
    name: 'Magenta',
    stroke: '#ff7ad9',
    strokeBoost: '#ffd0f1',
    thrustNormal: 'rgba(255,120,200,0.85)',
    thrustBoost: 'rgba(255,170,230,0.95)',
    trailColor: 'rgba(255,122,217,',
    shadowColorBoost: '#ff7ad9',
    shadowBlurBoost: 16,
    lineWidth: 1.6,
  },
];

let currentSkinIndex = 0;
(function loadSkinFromStorage() {
  try {
    const raw = localStorage.getItem('asteroids_ship_skin');
    if (raw === null) return;
    const n = parseInt(raw, 10);
    if (!Number.isNaN(n) && n >= 0 && n < SHIP_SKINS.length) currentSkinIndex = n;
  } catch (e) {}
})();

function getSkin() {
  return SHIP_SKINS[currentSkinIndex] || SHIP_SKINS[0];
}

function saveSkinToStorage() {
  try {
    localStorage.setItem('asteroids_ship_skin', String(currentSkinIndex));
  } catch (e) {}
}

// ── Estado del juego ──────────────────────────────────────────────────────────
let ship, bullets, asteroids, particles, powerUps;
let score, lives, level;
let state;      // 'playing' | 'dead' | 'gameover'
let deadTimer;
let starTimer;  // cuenta atrás para la próxima Estrella Fugaz

function spawnAsteroids(count) {
  for (let i = 0; i < count; i++) {
    let x, y;
    do {
      x = rand(0, W);
      y = rand(0, H);
    } while (Math.hypot(x - W / 2, y - H / 2) < SAFE_DIST);
    asteroids.push(new Asteroid(x, y, 3));
  }
}

function spawnShootingStar() {
  let x, y, tries = 0;
  do {
    x = rand(0, W);
    y = rand(0, H);
  } while (Math.hypot(x - W / 2, y - H / 2) < SAFE_DIST && ++tries < 40);
  asteroids.push(new ShootingStar(x, y));
}

// Suelta un power-up de un tipo que no esté ya en pantalla (evita duplicados)
function spawnPowerUp(x, y) {
  const types = Object.keys(POWERUP_TYPES).filter(t => !powerUps.some(p => p.type === t));
  if (types.length === 0) return;
  powerUps.push(new PowerUp(x, y, types[randInt(0, types.length - 1)]));
}

// Aparición al iniciar nivel: probabilidad creciente con el nivel (35% → 75%)
function maybeSpawnShootingStar() {
  if (Math.random() < Math.min(0.25 + level * 0.1, 0.75)) {
    spawnShootingStar();
    return true;
  }
  return false;
}

function initGame() {
  ship          = new Ship();
  bullets   = [];
  asteroids = [];
  particles = [];
  powerUps  = [];
  score  = 0;
  lives  = 3;
  level  = 1;
  state  = 'playing';
  spawnAsteroids(4);
  starTimer = maybeSpawnShootingStar() ? rand(20, 30) : rand(10, 16);
}

function nextLevel() {
  level++;
  bullets   = [];
  particles = [];
  powerUps  = [];
  ship.reset();
  spawnAsteroids(3 + level);
  starTimer = maybeSpawnShootingStar() ? rand(20, 30) : rand(10, 16);
}

function explode(x, y, count = 8) {
  for (let i = 0; i < count; i++) particles.push(new Particle(x, y));
}

// Explosión tenue cuando una Estrella Fugaz se apaga sola
function explodeExpiredStars() {
  for (const a of asteroids) {
    if (a instanceof ShootingStar && a.expired) {
      explode(a.x, a.y, 6);
      a.expired = false;
    }
  }
}

function killShip() {
  explode(ship.x, ship.y, 14);
  ship.dead = true;
  lives--;
  if (lives <= 0) {
    state = 'gameover';
  } else {
    state     = 'dead';
    deadTimer = 2;
  }
}

// ── Update ────────────────────────────────────────────────────────────────────
function update(dt) {
  if (state === 'gameover') {
    if (pressed('Space')) initGame();
    particles.forEach(p => p.update(dt));
    particles = particles.filter(p => !p.dead);
    return;
  }

  if (state === 'dead') {
    deadTimer -= dt;
    particles.forEach(p => p.update(dt));
    particles = particles.filter(p => !p.dead);
    asteroids.forEach(a => a.update(dt));
    explodeExpiredStars();
    asteroids = asteroids.filter(a => !a.dead);
    powerUps.forEach(p => p.update(dt));
    powerUps = powerUps.filter(p => !p.dead);
    if (deadTimer <= 0) { state = 'playing'; ship.reset(); }
    return;
  }

  // Cambiar skin (solo jugando)
  if (pressed('KeyC')) {
    currentSkinIndex = (currentSkinIndex + 1) % SHIP_SKINS.length;
    saveSkinToStorage();
  }

  // Disparar
  if (pressed('Space')) {
    bullets.push(...ship.tryShoot());
  }

  ship.update(dt);
  bullets.forEach(b => b.update(dt));
  asteroids.forEach(a => a.update(dt));
  particles.forEach(p => p.update(dt));
  powerUps.forEach(p => p.update(dt));

  // Estrella Fugaz: expiración y aparición por temporizador
  explodeExpiredStars();
  starTimer -= dt;
  if (starTimer <= 0) {
    if (asteroids.some(a => a instanceof ShootingStar && !a.dead)) {
      starTimer = 5;
    } else {
      spawnShootingStar();
      starTimer = rand(20, 30);
    }
  }

  bullets   = bullets.filter(b => !b.dead);
  particles = particles.filter(p => !p.dead);

  // Bala vs asteroide
  const newAsteroids = [];
  for (const b of bullets) {
    for (const a of asteroids) {
      if (!a.dead && !b.dead && dist(b, a) < a.radius) {
        b.dead = true;
        a.dead = true;
        score += a.points;
        explode(a.x, a.y, a.size * 5);
        newAsteroids.push(...a.split());
        const guaranteed = a instanceof ShootingStar;
        if (guaranteed || Math.random() < 0.18) {
          spawnPowerUp(a.x, a.y);
        }
      }
    }
  }
  asteroids = asteroids.filter(a => !a.dead).concat(newAsteroids);
  bullets   = bullets.filter(b => !b.dead);

  // Nave vs power-up
  for (const p of powerUps) {
    if (!p.dead && dist(ship, p) < ship.radius + p.radius) {
      p.dead = true;
      if (p.type === 'speed') ship.speedBoost = 5;
      else if (p.type === 'triple') ship.tripleShot = 5;
      else if (p.type === 'shield') ship.shield = 8;
    }
  }
  powerUps = powerUps.filter(p => !p.dead);

  // Nave vs asteroide (el escudo absorbe 1 impacto)
  if (ship.invincible <= 0) {
    const shieldFragments = [];
    for (const a of asteroids) {
      if (!a.dead && dist(ship, a) < ship.radius + a.radius * 0.82) {
        if (ship.shield > 0) {
          a.dead = true;
          score += a.points;
          explode(a.x, a.y, a.size * 5);
          shieldFragments.push(...a.split());
          ship.shield = 0;
          ship.invincible = Math.max(ship.invincible, 0.8);
          break;
        } else {
          killShip();
          break;
        }
      }
    }
    if (shieldFragments.length > 0) {
      asteroids = asteroids.filter(a => !a.dead).concat(shieldFragments);
    }
  }

  // Nivel completado
  if (asteroids.length === 0) nextLevel();
}

// ── Draw ──────────────────────────────────────────────────────────────────────
function drawLifeIcon(x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-Math.PI / 2);
  ctx.strokeStyle = '#fff';
  ctx.lineWidth   = 1.2;
  ctx.lineJoin    = 'round';
  ctx.beginPath();
  ctx.moveTo( 9,  0);
  ctx.lineTo(-6, -5);
  ctx.lineTo(-3,  0);
  ctx.lineTo(-6,  5);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
}

function drawHUD() {
  ctx.fillStyle = '#fff';
  ctx.font = '15px monospace';

  ctx.textAlign = 'left';
  ctx.fillText(`SCORE  ${score}`, 14, 26);

  ctx.textAlign = 'center';
  ctx.fillText(`NIVEL ${level}`, W / 2, 26);

  for (let i = 0; i < lives; i++)
    drawLifeIcon(W - 16 - i * 22, 18);

  let buffY = 48;
  if (ship && ship.speedBoost > 0 && state !== 'gameover') {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#7fdcff';
    ctx.font = '14px monospace';
    ctx.fillText(`VELOCIDAD ${ship.speedBoost.toFixed(1)}s`, 14, buffY);
    buffY += 20;
  }
  if (ship && ship.tripleShot > 0 && state !== 'gameover') {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ff7fd4';
    ctx.font = '14px monospace';
    ctx.fillText(`TRIPLE ${ship.tripleShot.toFixed(1)}s`, 14, buffY);
    buffY += 20;
  }
  if (ship && ship.shield > 0 && state !== 'gameover') {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#7dff9a';
    ctx.font = '14px monospace';
    ctx.fillText(`ESCUDO ${ship.shield.toFixed(1)}s`, 14, buffY);
    buffY += 20;
  }
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff';
  ctx.font = '14px monospace';
  ctx.fillText(`SKIN: ${getSkin().name}`, 14, buffY);
}

function drawOverlay(title, sub) {
  ctx.textAlign   = 'center';
  ctx.fillStyle   = '#fff';
  ctx.font        = 'bold 46px monospace';
  ctx.fillText(title, W / 2, H / 2 - 18);
  ctx.font        = '18px monospace';
  ctx.fillStyle   = 'rgba(255,255,255,0.65)';
  ctx.fillText(sub, W / 2, H / 2 + 22);
}

function draw() {
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);

  particles.forEach(p => p.draw());
  asteroids.forEach(a => a.draw());
  powerUps.forEach(p => p.draw());
  bullets.forEach(b => b.draw());
  ship.drawTrail();
  ship.draw();

  drawHUD();

  if (state === 'gameover')
    drawOverlay('GAME OVER', `PUNTAJE: ${score}   —   ESPACIO PARA REINICIAR`);
}

// ── Loop principal ────────────────────────────────────────────────────────────
let lastTime = null;

function loop(ts) {
  const dt = lastTime === null ? 0 : Math.min((ts - lastTime) / 1000, 0.05);
  lastTime = ts;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}

initGame();
requestAnimationFrame(loop);
