// ZONA DE COMBATE - juego arcade independiente (no requiere Supabase).
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const $ = (id) => document.getElementById(id);

const W = canvas.width, H = canvas.height;
const keys = new Set();
const pointer = { x: W / 2 + 100, y: H / 2, down: false, active: false };
let player, bullets, enemies, particles, score, wave, health, spawnTimer;
let running = false, paused = false, gameOver = false;
let lastTime = 0, fireCooldown = 0, soundOn = false, audioContext = null;
let best = Number(localStorage.getItem("zonaCombateBest") || 0);

$("best").textContent = formatScore(best);

function formatScore(value) { return String(value).padStart(6, "0"); }
function clamp(value, min, max) { return Math.max(min, Math.min(max, value)); }
function random(min, max) { return Math.random() * (max - min) + min; }

function resetGame() {
  player = { x: W / 2, y: H / 2, r: 15, speed: 245, angle: 0, invulnerable: 0 };
  bullets = []; enemies = []; particles = [];
  score = 0; wave = 1; health = 100; spawnTimer = 0.6; fireCooldown = 0;
  updateHud();
  gameOver = false; paused = false; running = true;
  $("startScreen").classList.add("hidden");
  $("pauseScreen").classList.add("hidden");
  $("gameOverScreen").classList.add("hidden");
  $("pauseBtn").textContent = "Ⅱ PAUSAR";
  lastTime = performance.now();
  requestAnimationFrame(loop);
}

function updateHud() {
  $("score").textContent = formatScore(score);
  $("wave").textContent = String(wave).padStart(2, "0");
  $("health").textContent = `${Math.max(0, Math.ceil(health))}%`;
  $("healthFill").style.width = `${clamp(health, 0, 100)}%`;
  $("healthFill").style.background = health < 30 ? "#ff684f" : "#72e6a2";
}

function spawnEnemy() {
  const side = Math.floor(Math.random() * 4);
  let x = side === 0 ? -25 : side === 1 ? W + 25 : random(0, W);
  let y = side === 2 ? -25 : side === 3 ? H + 25 : random(0, H);
  const tough = wave >= 3 && Math.random() < Math.min(.12 + wave * .025, .42);
  enemies.push({
    x, y, r: tough ? 19 : random(12, 16),
    speed: (tough ? 54 : 72) + wave * (tough ? 5 : 7),
    hp: tough ? 3 : 1, maxHp: tough ? 3 : 1,
    damage: tough ? 18 : 12, color: tough ? "#ffb14f" : "#ff704f"
  });
}

function shoot() {
  if (fireCooldown > 0 || !running || paused || gameOver) return;
  let targetAngle = player.angle;
  if (!pointer.active && enemies.length) {
    const nearest = enemies.reduce((a, b) =>
      Math.hypot(a.x - player.x, a.y - player.y) < Math.hypot(b.x - player.x, b.y - player.y) ? a : b);
    targetAngle = Math.atan2(nearest.y - player.y, nearest.x - player.x);
  }
  const speed = 610;
  bullets.push({
    x: player.x + Math.cos(targetAngle) * 20,
    y: player.y + Math.sin(targetAngle) * 20,
    vx: Math.cos(targetAngle) * speed,
    vy: Math.sin(targetAngle) * speed, life: 1.15
  });
  fireCooldown = .17;
  playTone(520, .045, "square", .025);
}

function playTone(freq, duration, type = "sine", volume = .035) {
  if (!soundOn) return;
  try {
    audioContext ||= new (window.AudioContext || window.webkitAudioContext)();
    const osc = audioContext.createOscillator();
    const gain = audioContext.createGain();
    osc.type = type; osc.frequency.value = freq;
    gain.gain.setValueAtTime(volume, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(.001, audioContext.currentTime + duration);
    osc.connect(gain); gain.connect(audioContext.destination);
    osc.start(); osc.stop(audioContext.currentTime + duration);
  } catch (_) {}
}

function burst(x, y, color, count = 9) {
  for (let i = 0; i < count; i++) {
    const a = random(0, Math.PI * 2), s = random(35, 180);
    particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: random(.2, .48), max: .48, color });
  }
}

function update(dt) {
  if (!running || paused || gameOver) return;
  const dx = (keys.has("KeyD") || keys.has("ArrowRight") ? 1 : 0) - (keys.has("KeyA") || keys.has("ArrowLeft") ? 1 : 0);
  const dy = (keys.has("KeyS") || keys.has("ArrowDown") ? 1 : 0) - (keys.has("KeyW") || keys.has("ArrowUp") ? 1 : 0);
  const length = Math.hypot(dx, dy) || 1;
  player.x = clamp(player.x + dx / length * player.speed * dt, player.r, W - player.r);
  player.y = clamp(player.y + dy / length * player.speed * dt, player.r, H - player.r);

  if (pointer.active) player.angle = Math.atan2(pointer.y - player.y, pointer.x - player.x);
  else if (enemies.length) {
    const nearest = enemies.reduce((a, b) =>
      Math.hypot(a.x - player.x, a.y - player.y) < Math.hypot(b.x - player.x, b.y - player.y) ? a : b);
    player.angle = Math.atan2(nearest.y - player.y, nearest.x - player.x);
  }

  fireCooldown = Math.max(0, fireCooldown - dt);
  if (keys.has("Space") || pointer.down) shoot();

  spawnTimer -= dt;
  if (spawnTimer <= 0) {
    spawnEnemy();
    spawnTimer = Math.max(.32, 1.25 - wave * .065) * random(.75, 1.2);
  }

  for (const b of bullets) { b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt; }
  bullets = bullets.filter(b => b.life > 0 && b.x > -20 && b.x < W + 20 && b.y > -20 && b.y < H + 20);

  for (const e of enemies) {
    const a = Math.atan2(player.y - e.y, player.x - e.x);
    e.x += Math.cos(a) * e.speed * dt;
    e.y += Math.sin(a) * e.speed * dt;
    if (Math.hypot(player.x - e.x, player.y - e.y) < player.r + e.r) {
      if (player.invulnerable <= 0) {
        health -= e.damage;
        player.invulnerable = .65;
        burst(player.x, player.y, "#38d9e6", 13);
        playTone(115, .12, "sawtooth", .06);
        e.hp = 0;
        if (health <= 0) endGame();
      }
    }
  }
  player.invulnerable = Math.max(0, player.invulnerable - dt);

  for (const b of bullets) {
    for (const e of enemies) {
      if (e.hp > 0 && Math.hypot(b.x - e.x, b.y - e.y) < e.r + 5) {
        e.hp--; b.life = 0;
        burst(b.x, b.y, "#ffd27a", 3);
        if (e.hp <= 0) {
          score += e.maxHp === 3 ? 35 : 10;
          burst(e.x, e.y, e.color, 13);
          playTone(180, .07, "triangle", .035);
        }
        break;
      }
    }
  }
  enemies = enemies.filter(e => e.hp > 0);
  for (const p of particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; p.vx *= .97; p.vy *= .97; }
  particles = particles.filter(p => p.life > 0);

  const nextWave = 1 + Math.floor(score / 180);
  if (nextWave > wave) { wave = nextWave; health = Math.min(100, health + 8); }
  updateHud();
}

function drawBackground() {
  ctx.fillStyle = "#0a1422"; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "rgba(91,125,158,.12)"; ctx.lineWidth = 1;
  for (let x = 0; x < W; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  for (let y = 0; y < H; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  ctx.strokeStyle = "rgba(56,217,230,.16)"; ctx.strokeRect(12, 12, W - 24, H - 24);
}

function draw() {
  drawBackground();
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const b of bullets) {
    ctx.fillStyle = "#ffe08a"; ctx.shadowColor = "#ffb84d"; ctx.shadowBlur = 12;
    ctx.beginPath(); ctx.arc(b.x, b.y, 4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.shadowBlur = 0;
  for (const e of enemies) {
    ctx.fillStyle = e.color; ctx.shadowColor = e.color; ctx.shadowBlur = 13;
    ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0; ctx.fillStyle = "#341c20";
    ctx.beginPath(); ctx.arc(e.x, e.y, e.r * .48, 0, Math.PI * 2); ctx.fill();
    if (e.maxHp > 1) {
      ctx.fillStyle = "#243348"; ctx.fillRect(e.x - 17, e.y - e.r - 9, 34, 4);
      ctx.fillStyle = "#ffd27a"; ctx.fillRect(e.x - 17, e.y - e.r - 9, 34 * e.hp / e.maxHp, 4);
    }
  }
  if (player) {
    ctx.save(); ctx.translate(player.x, player.y); ctx.rotate(player.angle);
    ctx.globalAlpha = player.invulnerable > 0 && Math.floor(performance.now() / 75) % 2 ? .35 : 1;
    ctx.fillStyle = "#d9fbff"; ctx.shadowColor = "#38d9e6"; ctx.shadowBlur = 18;
    ctx.fillRect(0, -5, 25, 10);
    ctx.fillStyle = "#38d9e6"; ctx.beginPath(); ctx.arc(0, 0, player.r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#0b2633"; ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fill();
    ctx.restore(); ctx.globalAlpha = 1; ctx.shadowBlur = 0;
  }
  if (paused) {
    ctx.fillStyle = "rgba(3,8,16,.45)"; ctx.fillRect(0, 0, W, H);
  }
}

function loop(timestamp) {
  if (!running) return;
  const dt = Math.min((timestamp - lastTime) / 1000, .035);
  lastTime = timestamp;
  update(dt); draw();
  if (running && !paused) requestAnimationFrame(loop);
}

function endGame() {
  health = 0; running = false; gameOver = true;
  if (score > best) { best = score; localStorage.setItem("zonaCombateBest", String(best)); }
  $("best").textContent = formatScore(best);
  $("finalScore").textContent = score;
  $("gameOverScreen").classList.remove("hidden");
  $("pauseBtn").textContent = "Ⅱ PAUSAR";
  draw();
}

function togglePause() {
  if (!running || gameOver) return;
  paused = !paused;
  $("pauseScreen").classList.toggle("hidden", !paused);
  $("pauseBtn").textContent = paused ? "▶ CONTINUAR" : "Ⅱ PAUSAR";
  if (!paused) { lastTime = performance.now(); requestAnimationFrame(loop); }
  else draw();
}

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return { x: (event.clientX - rect.left) * W / rect.width, y: (event.clientY - rect.top) * H / rect.height };
}

canvas.addEventListener("pointermove", e => {
  const p = canvasPoint(e); pointer.x = p.x; pointer.y = p.y; pointer.active = true;
});
canvas.addEventListener("pointerdown", e => {
  if (!running || paused) return;
  canvas.setPointerCapture?.(e.pointerId);
  const p = canvasPoint(e); pointer.x = p.x; pointer.y = p.y; pointer.active = true; pointer.down = true;
});
canvas.addEventListener("pointerup", () => pointer.down = false);
canvas.addEventListener("pointercancel", () => pointer.down = false);

window.addEventListener("keydown", e => {
  const key = e.code;
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(key)) e.preventDefault();
  keys.add(key);
  if (key === "KeyP" || key === "Escape") togglePause();
  if (key === "Enter" && (!running || gameOver)) resetGame();
});
window.addEventListener("keyup", e => keys.delete(e.code));
window.addEventListener("blur", () => { keys.clear(); pointer.down = false; });

document.querySelectorAll("[data-key]").forEach(button => {
  const key = button.dataset.key;
  const down = e => { e.preventDefault(); keys.add(key); };
  const up = e => { e.preventDefault(); keys.delete(key); };
  button.addEventListener("pointerdown", down);
  button.addEventListener("pointerup", up);
  button.addEventListener("pointerleave", up);
  button.addEventListener("pointercancel", up);
});
$("touchFire").addEventListener("pointerdown", e => { e.preventDefault(); pointer.down = true; });
["pointerup", "pointerleave", "pointercancel"].forEach(type => $("touchFire").addEventListener(type, () => pointer.down = false));

$("startBtn").addEventListener("click", resetGame);
$("restartBtn").addEventListener("click", resetGame);
$("resumeBtn").addEventListener("click", togglePause);
$("pauseBtn").addEventListener("click", togglePause);
$("soundBtn").addEventListener("click", () => {
  soundOn = !soundOn;
  $("soundBtn").textContent = soundOn ? "🔊 Sonido activado" : "🔇 Sonido apagado";
  $("soundBtn").setAttribute("aria-pressed", String(soundOn));
  if (soundOn) playTone(440, .08);
});

// Dibujo inicial de la arena.
player = { x: W / 2, y: H / 2, r: 15, angle: 0, invulnerable: 0 };
bullets = []; enemies = []; particles = [];
draw();
