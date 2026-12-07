// NOVA DRIFT: Artifact Run — per-frame simulation.
// Ship flight and fire, drone and asteroid behaviour, pickups, planet scans,
// and the win check. Runs only in the "play" state; rendering lives in render.js.
"use strict";

// ---------- Damage ----------
function hurtShip(dmg) {
  if (ship.invuln > 0) return;
  ship.hull = applyDamage(ship.hull, dmg);
  ship.invuln = 0.35; shake = Math.min(14, shake + dmg * 0.5);
  SFX.hurt();
  spawnParticles(ship.x, ship.y, 8, "#fca5a5", 120, 0.4, 3);
  if (isDestroyed(ship.hull)) endGame(false);
}

// ---------- Main update ----------
function update(dt) {
  elapsed += dt; stats.timeSec = elapsed;
  if (toastTimer > 0) { toastTimer -= dt; if (toastTimer <= 0) document.getElementById("toast").style.opacity = 0; }
  if (ship.invuln > 0) ship.invuln -= dt;
  if (fireCd > 0) fireCd -= dt;
  shake = Math.max(0, shake - dt * 30);

  // Aim at mouse (world coords)
  var mx = cam.x + (mouse.x - W / 2), my = cam.y + (mouse.y - H / 2);
  ship.angle = Math.atan2(my - ship.y, mx - ship.x);

  // Thrust
  var tx = 0, ty = 0;
  if (keys["KeyA"] || keys["ArrowLeft"]) tx -= 1;
  if (keys["KeyD"] || keys["ArrowRight"]) tx += 1;
  if (keys["KeyW"] || keys["ArrowUp"]) ty -= 1;
  if (keys["KeyS"] || keys["ArrowDown"]) ty += 1;
  var thrusting = (tx !== 0 || ty !== 0);
  ship.thrusting = thrusting;
  if (thrusting) {
    var len = Math.hypot(tx, ty); tx /= len; ty /= len;
    ship.thrustAng = Math.atan2(ty, tx);
    var power = thrustPower(upgrades.engine) * (ship.energy > 0 ? 1 : 0.25);
    ship.vx += tx * power * dt; ship.vy += ty * power * dt;
    if (ship.energy > 0) ship.energy = Math.max(0, ship.energy - 7 * dt);
    var back = Math.atan2(ty, tx) + Math.PI;
    for (var ep = 0; ep < 2; ep++) {
      particles.push({ x: ship.x + Math.cos(back) * 16 + rand(-3, 3), y: ship.y + Math.sin(back) * 16 + rand(-3, 3), vx: Math.cos(back) * rand(90, 170) + ship.vx * 0.3, vy: Math.sin(back) * rand(90, 170) + ship.vy * 0.3, life: rand(0.25, 0.6), maxLife: 0.6, color: Math.random() < 0.55 ? "#7cc4ff" : (Math.random() < 0.5 ? "#e0f2fe" : "#fbbf24"), size: rand(2.5, 5) });
    }
  } else if (ship.energy < 30) {
    ship.energy = Math.min(30, ship.energy + 2.5 * dt); // solar trickle
  }
  // Damping + speed cap
  var damp = Math.pow(0.35, dt);
  ship.vx *= damp; ship.vy *= damp;
  var sp = Math.hypot(ship.vx, ship.vy), cap = maxSpeed(upgrades.engine);
  if (sp > cap) { ship.vx = ship.vx / sp * cap; ship.vy = ship.vy / sp * cap; }
  ship.x += ship.vx * dt; ship.y += ship.vy * dt;
  ship.x = clamp(ship.x, -WORLD / 2, WORLD / 2);
  ship.y = clamp(ship.y, -WORLD / 2, WORLD / 2);

  // Fire
  if ((mouse.down || keys["Space"]) && fireCd <= 0 && ship.energy >= 1.5) {
    fireCd = fireInterval(upgrades.cannon);
    ship.energy -= 1.5;
    muzzleT = 0.07;
    bullets.push({ x: ship.x + Math.cos(ship.angle) * 26, y: ship.y + Math.sin(ship.angle) * 26, vx: Math.cos(ship.angle) * 620 + ship.vx * 0.4, vy: Math.sin(ship.angle) * 620 + ship.vy * 0.4, life: 1.1 });
    SFX.shoot();
  }

  // Bullets
  bullets = bullets.filter(function (b) {
    b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
    if (b.life <= 0) return false;
    for (var i = 0; i < asteroids.length; i++) {
      var a = asteroids[i];
      if (circlesCollide(b.x, b.y, 3, a.x, a.y, a.r)) {
        a.hp -= cannonDamage(upgrades.cannon); SFX.hit();
        spawnSparks(b.x, b.y, 7, "#ffe9b0", 260);
        spawnParticles(b.x, b.y, 4, "#d6c9a8", 90, 0.3, 2.5);
        if (a.hp <= 0) breakAsteroid(i);
        return false;
      }
    }
    for (var j = 0; j < drones.length; j++) {
      var d = drones[j];
      if (circlesCollide(b.x, b.y, 3, d.x, d.y, d.r)) {
        d.hp -= cannonDamage(upgrades.cannon); SFX.hit();
        spawnSparks(b.x, b.y, 9, "#fecdd3", 300);
        spawnParticles(b.x, b.y, 5, "#fda4af", 110, 0.3, 2.5);
        if (d.hp <= 0) destroyDrone(j);
        return false;
      }
    }
    return true;
  });

  // Asteroids
  asteroids.forEach(function (a) {
    a.x += a.vx * dt; a.y += a.vy * dt; a.rot += a.vr * dt;
    if (a.x < -WORLD / 2) a.x = -WORLD / 2; if (a.x > WORLD / 2) a.x = WORLD / 2;
    if (a.y < -WORLD / 2) a.y = -WORLD / 2; if (a.y > WORLD / 2) a.y = WORLD / 2;
    if (circlesCollide(ship.x, ship.y, ship.r, a.x, a.y, a.r * 0.85)) {
      hurtShip(12);
      var ang = Math.atan2(ship.y - a.y, ship.x - a.x);
      ship.vx = Math.cos(ang) * 180; ship.vy = Math.sin(ang) * 180;
      a.hp -= 1;
    }
  });
  asteroids = asteroids.filter(function (a) { if (a.hp <= 0) { dropOre(a.x, a.y, oreFromAsteroid(a.r, Math.random())); SFX.boom(); spawnParticles(a.x, a.y, 16, "#d6c9a8", 160, 0.6, 3.5); spawnSparks(a.x, a.y, 10, "#ffe9b0", 320); spawnRing(a.x, a.y, "rgba(214,201,168,.8)", a.r * 2.2, 0.45); return false; } return true; });

  // Drones
  drones.forEach(function (d) {
    var dd = dist(d.x, d.y, ship.x, ship.y);
    var chasing = dd < 650;
    var orbitR = chasing ? 90 : d.home.r + 110;
    var anchor = chasing ? ship : d.home;
    var txp = anchor.x + Math.cos(elapsed * 0.7 + d.phase) * orbitR;
    var typ = anchor.y + Math.sin(elapsed * 0.7 + d.phase) * orbitR;
    var ang = Math.atan2(typ - d.y, txp - d.x);
    var accel = dd < 650 ? 150 : 90;
    d.vx += Math.cos(ang) * accel * dt; d.vy += Math.sin(ang) * accel * dt;
    var dsp = Math.hypot(d.vx, d.vy), dcap = 165;
    if (dsp > dcap) { d.vx = d.vx / dsp * dcap; d.vy = d.vy / dsp * dcap; }
    d.x += d.vx * dt; d.y += d.vy * dt;
    d.cd -= dt;
    if (dd < 520 && d.cd <= 0) {
      d.cd = rand(1.1, 1.9);
      var fa = Math.atan2(ship.y - d.y, ship.x - d.x) + rand(-0.06, 0.06);
      enemyBullets.push({ x: d.x, y: d.y, vx: Math.cos(fa) * 330, vy: Math.sin(fa) * 330, life: 2.2 });
      beep(520, 0.07, "square", 0.02, -200);
    }
    if (circlesCollide(ship.x, ship.y, ship.r, d.x, d.y, d.r)) {
      hurtShip(10); d.hp -= 1;
      if (d.hp <= 0) d.dead = true;
    }
  });
  drones = drones.filter(function (d) { if (d.dead) { stats.dronesDestroyed++; logDiscovery("Drone destroyed"); dropOre(d.x, d.y, 3 + Math.floor(Math.random() * 4)); SFX.boom(); spawnParticles(d.x, d.y, 24, "#fda4af", 200, 0.8, 3.5); spawnSparks(d.x, d.y, 14, "#fecdd3", 380); spawnRing(d.x, d.y, "rgba(251,113,133,.85)", 90, 0.5); return false; } return true; });

  // Enemy bullets
  enemyBullets = enemyBullets.filter(function (b) {
    b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
    if (b.life <= 0) return false;
    if (circlesCollide(b.x, b.y, 3, ship.x, ship.y, ship.r)) { hurtShip(6); return false; }
    return true;
  });

  // Pickups (magnet)
  pickups = pickups.filter(function (p) {
    p.life -= dt;
    var pd = dist(p.x, p.y, ship.x, ship.y);
    if (pd < 110) { var pa = Math.atan2(ship.y - p.y, ship.x - p.x); p.x += Math.cos(pa) * 260 * dt; p.y += Math.sin(pa) * 260 * dt; }
    if (pd < 26) {
      var room = cargoCapacity(upgrades.cargo) - ship.ore;
      if (room > 0) {
        var take = Math.min(room, p.amount);
        ship.ore += take; stats.oreMined += take; SFX.pickup();
        if (elapsed - lastOreLog > 6) { logDiscovery("Ore recovered +" + take); lastOreLog = elapsed; }
        spawnParticles(ship.x, ship.y, 6, "#fbbf24", 80, 0.35, 2.5);
        return p.amount - take > 0 ? (p.amount -= take, true) : false;
      }
      return p.life > 0;
    }
    return p.life > 0;
  });

  // Planet scans: flying close answers whether an artifact signal is there
  planets.forEach(function (p) {
    if (!p.scanned && dist(ship.x, ship.y, p.x, p.y) < p.r + 460) {
      p.scanned = true;
      scanFlashT = 0.9;
      spawnRing(ship.x, ship.y, "rgba(125,211,252,.9)", p.r + 460, 0.9);
      logDiscovery("Scanned " + p.name + (p.hasArtifact ? " — artifact signal" : " — no artifact"));
      SFX.scan();
      toast(p.name + (p.hasArtifact ? ": artifact signal" : ": no artifact"));
    }
  });

  // Particles
  particles = particles.filter(function (p) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
    p.vx *= Math.pow(0.2, dt); p.vy *= Math.pow(0.2, dt);
    return p.life > 0;
  });

  // Visual timers and shockwave rings
  sonarT += dt; if (sonarT > 2.6) sonarT -= 2.6;
  if (muzzleT > 0) muzzleT -= dt;
  if (scanFlashT > 0) scanFlashT -= dt;
  rings = rings.filter(function (r) {
    r.life -= dt;
    r.r = r.maxR * (1 - Math.max(0, r.life) / r.maxLife);
    return r.life > 0;
  });

  // Camera
  cam.x += (ship.x - cam.x) * Math.min(1, dt * 4);
  cam.y += (ship.y - cam.y) * Math.min(1, dt * 4);

  // Win check
  if (checkWin(ship.artifacts, TOTAL_ARTIFACTS, ship.x, ship.y, beacon.x, beacon.y, beacon.r)) endGame(true);
}

// ---------- Helpers ----------
function breakAsteroid(i) { asteroids[i].hp = 0; }
function destroyDrone(j) { drones[j].dead = true; }
function dropOre(x, y, amount) {
  var n = Math.min(4, amount);
  for (var i = 0; i < n; i++) {
    var a = rand(0, Math.PI * 2);
    pickups.push({ x: x + Math.cos(a) * rand(4, 26), y: y + Math.sin(a) * rand(4, 26), amount: Math.ceil(amount / n), life: 25 });
  }
}
function nearestPlanet() {
  var best = null, bd = 1e9;
  planets.forEach(function (p) { var d = dist(ship.x, ship.y, p.x, p.y) - p.r; if (d < bd) { bd = d; best = p; } });
  return { planet: best, edgeDist: bd };
}
function canLand() {
  var np = nearestPlanet();
  var speed = Math.hypot(ship.vx, ship.vy);
  return np.edgeDist < 60 && landingSpeedOk(speed) ? np.planet : null;
}
