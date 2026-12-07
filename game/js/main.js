// NOVA DRIFT: Artifact Run — game flow, input, main loop, screenshot staging.
// Screens: title, play, landed, paused, end. The ?shot= scenes stage real game
// states for the entry screenshots (explore, combat, land, win).
"use strict";

// ---------- Flow ----------
function startGame() {
  ensureAudio();
  resetGame();
  state = "play";
  document.getElementById("title").classList.add("hidden");
  document.getElementById("end").classList.add("hidden");
  document.getElementById("paused").classList.add("hidden");
  document.getElementById("landpanel").classList.add("hidden");
  logDiscovery("Beacon link established");
  logDiscovery("5 artifact signals detected");
  toast("Recover 5 artifacts");
}
function endGame(won) {
  if (state === "end") return;
  stats.won = won; stats.artifacts = ship.artifacts;
  state = "end";
  document.getElementById("toast").style.opacity = 0; toastTimer = 0;
  if (!won) { SFX.boom(); spawnParticles(ship.x, ship.y, 60, "#fca5a5", 260, 1.2, 4); shake = 16; }
  else { SFX.artifact(); logDiscovery("All artifacts delivered"); }
  var t = document.getElementById("endTitle");
  t.textContent = won ? "MISSION COMPLETE" : "SHIP DESTROYED";
  t.className = "endtitle " + (won ? "win" : "lose");
  var mm = Math.floor(stats.timeSec / 60), ss = Math.floor(stats.timeSec % 60);
  document.getElementById("endStats").innerHTML =
    "Artifacts <b>" + stats.artifacts + "/" + TOTAL_ARTIFACTS + "</b><br>" +
    "Drones destroyed <b>" + stats.dronesDestroyed + "</b><br>" +
    "Ore mined <b>" + stats.oreMined + "</b><br>" +
    "Time <b>" + mm + ":" + (ss < 10 ? "0" : "") + ss + "</b><br>" +
    "Score <b>" + computeScore(stats) + "</b>";
  setTimeout(function () { document.getElementById("end").classList.remove("hidden"); }, won ? 400 : 900);
}
function togglePause() {
  if (state === "play") { state = "paused"; document.getElementById("paused").classList.remove("hidden"); }
  else if (state === "paused") { state = "play"; document.getElementById("paused").classList.add("hidden"); }
}
document.getElementById("startBtn").onclick = startGame;
document.getElementById("againBtn").onclick = startGame;
document.getElementById("resumeBtn").onclick = togglePause;
document.getElementById("restartBtn").onclick = startGame;

// ---------- Input ----------
window.addEventListener("keydown", function (e) {
  keys[e.code] = true;
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].indexOf(e.code) >= 0) e.preventDefault();
  ensureAudio();
  if (e.code === "KeyM") { muted = !muted; toast(muted ? "Sound off" : "Sound on"); }
  if (e.code === "KeyP" || e.code === "Escape") { if (state === "play" || state === "paused") togglePause(); }
  if (e.code === "Enter" && (state === "title" || state === "end")) startGame();
  if (e.code === "KeyR" && state === "end") startGame();
  if (e.code === "KeyE") {
    if (state === "play") { var p = canLand(); if (p) openLanding(p); }
    else if (state === "landed") closeLanding();
  }
});
window.addEventListener("keyup", function (e) { keys[e.code] = false; });
canvas.addEventListener("mousemove", function (e) { mouse.x = e.clientX; mouse.y = e.clientY; });
canvas.addEventListener("mousedown", function (e) { mouse.down = true; ensureAudio(); });
window.addEventListener("mouseup", function () { mouse.down = false; });
canvas.addEventListener("contextmenu", function (e) { e.preventDefault(); });

// ---------- Main loop ----------
var lastTs = 0;
function frame(ts) {
  requestAnimationFrame(frame);
  if (!lastTs) lastTs = ts;
  var dt = Math.min(0.033, (ts - lastTs) / 1000);
  lastTs = ts;
  if (shotFreeze) { render(); return; }
  if (state === "play") update(dt);
  else if (state === "end") {
    particles = particles.filter(function (p) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; return p.life > 0; });
    rings = rings.filter(function (r) { r.life -= dt; r.r = r.maxR * (1 - Math.max(0, r.life) / r.maxLife); return r.life > 0; });
    shake = Math.max(0, shake - dt * 30);
  } else if (state === "title") {
    elapsed += dt;
    cam.x = Math.sin(elapsed * 0.05) * 300; cam.y = Math.cos(elapsed * 0.04) * 300;
  }
  render();
}
resetGame();
state = "title";

// ---------- Screenshot staging (?shot=explore|combat|land|win) ----------
// Each scene stages a real mid-game state, then freezes the frame so the
// screenshot catches the intended composition: ship, planet, guards, ore
// field, sonar sweep, route line and HUD all in place.
(function () {
  var q = new URLSearchParams(window.location.search);
  var shot = q.get("shot");
  if (!shot) return;
  muted = true; shotMode = true;
  function hideToast() { document.getElementById("toast").style.opacity = 0; toastTimer = 0; }
  function seedLog(entries) {
    entries.forEach(function (e) { discoveryLog.push({ t: e[0], text: e[1] }); });
  }
  function placeAsteroid(x, y, r, oreRich) {
    var a = makeAsteroid(x, y);
    a.r = r; a.hp = Math.ceil(r / 12); a.oreRich = oreRich; a.vx = 0; a.vy = 0;
    asteroids.push(a);
    return a;
  }
  function placeDrone(x, y, home, hp) {
    var d = makeDrone(x, y, home);
    d.hp = hp; d.vx = 0; d.vy = 0;
    drones.push(d);
    return d;
  }
  function exhaustTrail(n, spread) {
    var back = ship.thrustAng + Math.PI;
    for (var i = 0; i < n; i++) {
      var d = 18 + i * 9;
      particles.push({
        x: ship.x + Math.cos(back) * d + rand(-spread, spread), y: ship.y + Math.sin(back) * d + rand(-spread, spread),
        vx: Math.cos(back) * 60, vy: Math.sin(back) * 60,
        life: 0.6 - i * 0.04, maxLife: 0.6,
        color: i % 3 === 0 ? "#fbbf24" : (i % 3 === 1 ? "#7cc4ff" : "#e0f2fe"),
        size: 4.5 - i * 0.3
      });
    }
  }
  if (shot === "explore") {
    startGame();
    planets[0].hasArtifact = false; planets[0].scanned = true;
    ship.artifacts = 1; stats.artifacts = 1; ship.ore = 26; ship.hull = 84; ship.energy = 68;
    seedLog([[47, "Scanned EMBER — artifact signal"], [96, "Artifact recovered — EMBER"], [121, "Ore recovered +12"]]);
    var p = planets[1]; // VERDIA, unscanned: its signal pulses are broadcasting
    ship.x = p.x - 430; ship.y = p.y + 200;
    ship.thrusting = true; ship.thrustAng = Math.atan2(-200, 430);
    ship.angle = ship.thrustAng;
    ship.vx = 128; ship.vy = -60;
    mouse.x = W * 0.68; mouse.y = H * 0.3;
    elapsed = 132; sonarT = 1.55;
    asteroids = []; drones = []; pickups = []; particles = []; bullets = []; enemyBullets = []; rings = [];
    placeAsteroid(ship.x + 190, ship.y - 60, 30, true);
    placeAsteroid(ship.x + 300, ship.y + 70, 22, false);
    placeAsteroid(ship.x + 120, ship.y + 150, 26, true);
    placeAsteroid(ship.x - 240, ship.y - 190, 36, false);
    placeAsteroid(ship.x + 250, ship.y - 280, 20, true);
    placeAsteroid(ship.x - 90, ship.y + 260, 24, false);
    for (var oi = 0; oi < 7; oi++) {
      pickups.push({ x: ship.x + 150 + oi * 38 + rand(-14, 14), y: ship.y - 20 + rand(-46, 46), amount: 3, life: 25 });
    }
    var gd = placeDrone(p.x - p.r - 70, p.y + 40, p, 3);
    placeDrone(p.x + 150, p.y - 40, p, 3);
    exhaustTrail(9, 3);
    for (var bi = 0; bi < 3; bi++) {
      var bf = 0.22 + bi * 0.22;
      bullets.push({ x: ship.x + (gd.x - ship.x) * bf, y: ship.y + (gd.y - ship.y) * bf, vx: (gd.x - ship.x) * 2.2, vy: (gd.y - ship.y) * 2.2, life: 1 });
    }
    muzzleT = 0.05;
    cam.x = ship.x; cam.y = ship.y;
    hideToast();
    shotFreeze = true;
  } else if (shot === "combat") {
    startGame();
    [0, 1, 2].forEach(function (i) { planets[i].hasArtifact = false; planets[i].scanned = true; });
    planets[4].scanned = true;
    ship.artifacts = 3; stats.artifacts = 3; ship.ore = 41;
    upgrades.cannon = 2; upgrades.engine = 1; upgrades.hull = 1; upgrades.cargo = 1; ship.hull = 58; ship.energy = 17;
    seedLog([[58, "Artifact recovered — EMBER"], [143, "Artifact recovered — VERDIA"], [229, "Artifact recovered — CRYON"], [261, "Scanned UMBRA — artifact signal"]]);
    var u = planets[4]; // UMBRA
    ship.x = u.x + 380; ship.y = u.y + 60;
    ship.thrusting = true; ship.thrustAng = -0.5;
    ship.angle = -0.62;
    ship.vx = 90; ship.vy = -40;
    mouse.x = W * 0.68; mouse.y = H * 0.3;
    elapsed = 282; sonarT = 0.7; muzzleT = 0.06;
    asteroids = []; drones = []; pickups = []; particles = []; bullets = []; enemyBullets = []; rings = [];
    placeAsteroid(ship.x - 300, ship.y - 240, 34, true);
    placeAsteroid(ship.x + 380, ship.y + 230, 26, false);
    placeAsteroid(ship.x - 160, ship.y + 280, 22, true);
    // target drone upper-right, taking fire
    var td = placeDrone(ship.x + 300, ship.y - 190, u, 1);
    placeDrone(ship.x + 130, ship.y - 260, u, 2);
    placeDrone(ship.x - 230, ship.y - 120, u, 3);
    placeDrone(ship.x + 240, ship.y + 150, u, 3);
    // exploding drone between ship and target
    var ex = ship.x + 190, ey = ship.y - 118;
    spawnSparks(ex, ey, 24, "#fecdd3", 420);
    spawnSparks(ex, ey, 12, "#fde68a", 300);
    spawnParticles(ex, ey, 26, "#fda4af", 220, 0.8, 4);
    spawnParticles(ex, ey, 10, "#fff1f2", 120, 0.5, 3);
    spawnRing(ex, ey, "rgba(251,113,133,.9)", 100, 0.5);
    rings[0].life = 0.3; rings[0].r = 40;
    particles.forEach(function (pt) { pt.life = pt.maxLife * rand(0.55, 0.92); });
    // tracer burst toward the target drone
    for (var ci = 0; ci < 4; ci++) {
      var f = 0.18 + ci * 0.2;
      bullets.push({ x: ship.x + (td.x - ship.x) * f, y: ship.y + (td.y - ship.y) * f, vx: (td.x - ship.x) * 1.9, vy: (td.y - ship.y) * 1.9, life: 1 });
    }
    spawnSparks(td.x - 12, td.y + 8, 10, "#fecdd3", 320);
    // inbound enemy fire from the left drone
    for (var ei = 0; ei < 4; ei++) {
      var ef2 = 0.25 + ei * 0.18;
      enemyBullets.push({ x: ship.x - 230 + 230 * ef2, y: ship.y - 120 + 120 * ef2, vx: 330, vy: 165, life: 2 });
    }
    exhaustTrail(8, 3);
    cam.x = ship.x; cam.y = ship.y;
    hideToast();
    shotFreeze = true;
  } else if (shot === "land") {
    startGame();
    planets[0].hasArtifact = false; planets[0].scanned = true; planets[1].scanned = true;
    ship.artifacts = 1; stats.artifacts = 1; ship.ore = 34; ship.hull = 64;
    upgrades.cannon = 1; upgrades.cargo = 1; upgrades.engine = 1;
    seedLog([[52, "Scanned EMBER — artifact signal"], [101, "Artifact recovered — EMBER"], [168, "Scanned VERDIA — artifact signal"]]);
    ship.x = planets[1].x + 380; ship.y = planets[1].y + 60;
    ship.angle = Math.PI;
    elapsed = 182; sonarT = 1.1;
    asteroids = []; drones = []; pickups = []; particles = []; bullets = []; enemyBullets = []; rings = [];
    placeAsteroid(ship.x - 560, ship.y + 180, 30, true);
    placeAsteroid(ship.x + 380, ship.y + 200, 24, false);
    placeAsteroid(ship.x + 300, ship.y - 260, 20, true);
    placeDrone(planets[1].x - 40, planets[1].y - planets[1].r - 70, planets[1], 3);
    placeDrone(ship.x + 330, ship.y - 220, planets[1], 3);
    cam.x = ship.x; cam.y = ship.y;
    openLanding(planets[1]);
    document.getElementById("lpMine").click();
    hideToast();
    shotFreeze = true;
  } else if (shot === "win") {
    startGame();
    planets.forEach(function (p) { p.hasArtifact = false; p.scanned = true; });
    ship.artifacts = 5; stats.artifacts = 5; stats.dronesDestroyed = 11; stats.oreMined = 214;
    ship.ore = 58; upgrades.hull = 1; upgrades.cannon = 2; upgrades.cargo = 2; upgrades.engine = 1; ship.hull = 121; ship.energy = 88;
    seedLog([[101, "Artifact recovered — EMBER"], [214, "Artifact recovered — VERDIA"], [352, "Artifact recovered — CRYON"], [498, "Artifact recovered — AURUM"], [633, "Artifact recovered — UMBRA"]]);
    ship.x = 300; ship.y = 90; ship.angle = Math.atan2(-90, -300);
    elapsed = 754; stats.timeSec = 754;
    asteroids = []; drones = []; pickups = []; particles = []; bullets = []; enemyBullets = []; rings = [];
    placeAsteroid(-460, -160, 32, true);
    placeAsteroid(520, 60, 26, false);
    placeAsteroid(-420, 320, 22, false);
    spawnParticles(0, 0, 55, "#fbbf24", 280, 1.2, 5);
    spawnParticles(0, 0, 34, "#34d399", 210, 1.2, 4.5);
    spawnParticles(0, 0, 20, "#7dd3fc", 160, 1.2, 4);
    spawnSparks(0, 0, 22, "#fef3c7", 480);
    particles.forEach(function (pt) { pt.x += pt.vx * 0.55; pt.y += pt.vy * 0.55; pt.life = pt.maxLife * rand(0.55, 0.9); });
    spawnRing(0, 0, "rgba(251,191,36,.9)", 300, 1.2);
    rings[0].life = 0.6; rings[0].r = 150;
    spawnRing(0, 0, "rgba(52,211,153,.85)", 210, 1.2);
    rings[1].life = 0.85; rings[1].r = 61;
    cam.x = 0; cam.y = 150;
    endGame(true);
    document.getElementById("end").classList.remove("hidden");
    hideToast();
    shotFreeze = true;
  }
})();
requestAnimationFrame(frame);
