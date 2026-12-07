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
  if (state === "play") update(dt);
  else if (state === "end") {
    particles = particles.filter(function (p) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; return p.life > 0; });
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
(function () {
  var q = new URLSearchParams(window.location.search);
  var shot = q.get("shot");
  if (!shot) return;
  muted = true; shotMode = true;
  function seedLog(entries) {
    entries.forEach(function (e) { discoveryLog.push({ t: e[0], text: e[1] }); });
  }
  if (shot === "explore") {
    startGame();
    planets[0].hasArtifact = false; planets[0].scanned = true;
    ship.artifacts = 1; stats.artifacts = 1; ship.ore = 26; ship.hull = 84;
    seedLog([[47, "Scanned EMBER — artifact signal"], [96, "Artifact recovered — EMBER"], [121, "Ore recovered +12"]]);
    var p = planets[1];
    ship.x = p.x - 430; ship.y = p.y + 210; ship.vx = 110; ship.vy = -30;
    mouse.x = W * 0.66; mouse.y = H * 0.4;
    elapsed = 132;
    for (var i = 0; i < 24; i++) particles.push({ x: ship.x + rand(-160, 160), y: ship.y + rand(-120, 120), vx: rand(-40, 40), vy: rand(-40, 40), life: rand(0.3, 1), maxLife: 1, color: i % 2 ? "#7cc4ff" : "#fbbf24", size: rand(2, 4) });
    for (var j = 0; j < 5; j++) bullets.push({ x: ship.x + 60 + j * 46, y: ship.y - 30 - j * 22, vx: 620, vy: -240, life: 1 });
    cam.x = ship.x; cam.y = ship.y;
    for (var k = 0; k < 80; k++) update(1 / 60);
  } else if (shot === "combat") {
    startGame();
    [0, 1, 2].forEach(function (i) { planets[i].hasArtifact = false; planets[i].scanned = true; });
    ship.artifacts = 3; stats.artifacts = 3; ship.ore = 41;
    upgrades.cannon = 2; upgrades.engine = 1; upgrades.hull = 1; upgrades.cargo = 1; ship.hull = 96;
    seedLog([[58, "Artifact recovered — EMBER"], [143, "Artifact recovered — VERDIA"], [229, "Artifact recovered — CRYON"], [261, "Scanned UMBRA — artifact signal"]]);
    var u = planets[4];
    ship.x = u.x + 360; ship.y = u.y + 150;
    mouse.x = W * 0.6; mouse.y = H * 0.35; mouse.down = true;
    elapsed = 282;
    cam.x = ship.x; cam.y = ship.y;
    for (var m = 0; m < 170; m++) update(1 / 60);
    mouse.down = false;
    ship.invuln = 0;
  } else if (shot === "land") {
    startGame();
    planets[0].hasArtifact = false; planets[0].scanned = true; planets[1].scanned = true;
    ship.artifacts = 1; stats.artifacts = 1; ship.ore = 24; ship.hull = 64;
    upgrades.cannon = 1; upgrades.cargo = 1;
    seedLog([[52, "Scanned EMBER — artifact signal"], [101, "Artifact recovered — EMBER"], [168, "Scanned VERDIA — artifact signal"]]);
    ship.x = planets[1].x; ship.y = planets[1].y + planets[1].r + 30;
    elapsed = 182;
    cam.x = ship.x; cam.y = ship.y;
    for (var n = 0; n < 30; n++) update(1 / 60);
    openLanding(planets[1]);
    document.getElementById("lpMine").click();
  } else if (shot === "win") {
    startGame();
    planets.forEach(function (p) { p.hasArtifact = false; p.scanned = true; });
    ship.artifacts = 5; stats.artifacts = 5; stats.dronesDestroyed = 11; stats.oreMined = 214;
    ship.ore = 58; upgrades.hull = 1; upgrades.cannon = 2; upgrades.cargo = 2; upgrades.engine = 1; ship.hull = 121;
    seedLog([[101, "Artifact recovered — EMBER"], [214, "Artifact recovered — VERDIA"], [352, "Artifact recovered — CRYON"], [498, "Artifact recovered — AURUM"], [633, "Artifact recovered — UMBRA"]]);
    ship.x = 40; ship.y = 70; elapsed = 754; stats.timeSec = 754;
    cam.x = ship.x; cam.y = ship.y;
    endGame(true);
    document.getElementById("end").classList.remove("hidden");
  }
})();
requestAnimationFrame(frame);
