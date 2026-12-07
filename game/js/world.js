// NOVA DRIFT: Artifact Run — the world: canvas, sector layout, entity factories,
// run state, and the discovery log that records what the player finds.
"use strict";

// ---------- Canvas ----------
var canvas = document.getElementById("game");
var ctx = canvas.getContext("2d");
var W = 0, H = 0, DPR = 1;
function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  W = window.innerWidth; H = window.innerHeight;
  canvas.width = W * DPR; canvas.height = H * DPR;
  canvas.style.width = W + "px"; canvas.style.height = H + "px";
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
}
window.addEventListener("resize", resize); resize();

// ---------- Sector ----------
var WORLD = 6400;
var PLANET_DEFS = [
  { name: "EMBER",  x: -1500, y: -1200, r: 120, c1: "#ff9a5c", c2: "#c2410c", c3: "#7c2d12", guards: 1, oreReserve: 90,  sub: "Volcanic world" },
  { name: "VERDIA", x: 1700,  y: -1500, r: 135, c1: "#86efac", c2: "#16a34a", c3: "#14532d", guards: 2, oreReserve: 110, sub: "Jungle world" },
  { name: "CRYON",  x: -1900, y: 1500,  r: 125, c1: "#bae6fd", c2: "#38bdf8", c3: "#0c4a6e", guards: 3, oreReserve: 120, sub: "Frozen world" },
  { name: "AURUM",  x: 2000,  y: 1600,  r: 140, c1: "#fde68a", c2: "#d97706", c3: "#78350f", guards: 4, oreReserve: 160, sub: "Golden desert" },
  { name: "UMBRA",  x: 0,     y: -2500, r: 150, c1: "#c4b5fd", c2: "#7c3aed", c3: "#2e1065", guards: 5, oreReserve: 180, sub: "Shadow world" }
];
var TOTAL_ARTIFACTS = PLANET_DEFS.length;

// ---------- Run state ----------
var state = "title"; // title | play | landed | paused | end
var ship, planets, asteroids, drones, bullets, enemyBullets, pickups, particles, stars, nebulas, rings;
var cam = { x: 0, y: 0 };
var keys = {}, mouse = { x: W / 2, y: H / 2, down: false };
var stats, upgrades, landedPlanet = null, fireCd = 0, elapsed = 0, shake = 0, toastTimer = 0;
var beacon = { x: 0, y: 0, r: 130 };
// Visual-only timers: sonar sweep around the ship, scan flash, muzzle flash.
var sonarT = 0, scanFlashT = 0, muzzleT = 0, shotFreeze = false;

// ---------- Discovery log ----------
// Every find lands here with its mission time: scans, artifacts, ore, kills, upgrades.
var discoveryLog = [];
var lastOreLog = -99;
function logDiscovery(text) {
  discoveryLog.push({ t: elapsed, text: text });
  if (discoveryLog.length > 24) discoveryLog.shift();
}

// ---------- Entity factories ----------
function rand(a, b) { return a + Math.random() * (b - a); }
function makeStars() {
  stars = [];
  var starCols = ["#e0ecff", "#e0ecff", "#e0ecff", "#a5c8ff", "#ffd9a0", "#ffffff"];
  var counts = [240, 190, 140, 80], pars = [0.18, 0.38, 0.62, 0.88];
  for (var layer = 0; layer < 4; layer++) {
    var arr = [];
    for (var i = 0; i < counts[layer]; i++) {
      arr.push({
        x: rand(-WORLD / 2, WORLD / 2), y: rand(-WORLD / 2, WORLD / 2),
        s: rand(0.6, 1.4 + layer * 0.5), tw: rand(0, 6.28),
        c: starCols[Math.floor(Math.random() * starCols.length)],
        bright: Math.random() < 0.05
      });
    }
    stars.push({ par: pars[layer], arr: arr });
  }
  nebulas = [];
  var cols = ["rgba(59,130,246,.13)", "rgba(168,85,247,.12)", "rgba(20,184,166,.11)", "rgba(236,72,153,.10)", "rgba(245,158,11,.08)"];
  for (var j = 0; j < 22; j++) {
    var blobs = [];
    for (var b = 0; b < 3; b++) blobs.push({ dx: rand(-160, 160), dy: rand(-120, 120), r: rand(0.45, 0.8) });
    nebulas.push({ x: rand(-WORLD / 2, WORLD / 2), y: rand(-WORLD / 2, WORLD / 2), r: rand(380, 900), c: cols[j % cols.length], blobs: blobs });
  }
}
function makeAsteroid(x, y) {
  var r = rand(16, 42);
  var verts = [];
  var n = 9;
  for (var i = 0; i < n; i++) verts.push(rand(0.7, 1.15));
  var craters = [];
  var nc = 2 + Math.floor(Math.random() * 3);
  for (var c = 0; c < nc; c++) craters.push({ dx: rand(-0.5, 0.5), dy: rand(-0.5, 0.5), r: rand(0.12, 0.26) });
  return { x: x, y: y, vx: rand(-22, 22), vy: rand(-22, 22), r: r, hp: Math.ceil(r / 12), rot: rand(0, 6.28), vr: rand(-0.6, 0.6), verts: verts, craters: craters, oreRich: Math.random() < 0.35 };
}
function makeDrone(x, y, home) {
  return { x: x, y: y, vx: 0, vy: 0, r: 14, hp: 3, home: home, cd: rand(0.6, 1.6), phase: rand(0, 6.28) };
}
function resetGame() {
  upgrades = { hull: 0, engine: 0, cannon: 0, cargo: 0, fuel: 0 };
  ship = { x: 0, y: 220, vx: 0, vy: 0, angle: -Math.PI / 2, r: 14, hull: maxHull(0), energy: maxEnergy(0), ore: 0, artifacts: 0, invuln: 0, thrusting: false, thrustAng: 0 };
  planets = PLANET_DEFS.map(function (p) {
    return { name: p.name, x: p.x, y: p.y, r: p.r, c1: p.c1, c2: p.c2, c3: p.c3, sub: p.sub, guards: p.guards, oreReserve: p.oreReserve, hasArtifact: true, scanned: false, seed: Math.random() * 100 };
  });
  asteroids = [];
  for (var i = 0; i < 90; i++) {
    var ax = rand(-WORLD / 2 + 100, WORLD / 2 - 100), ay = rand(-WORLD / 2 + 100, WORLD / 2 - 100);
    if (dist(ax, ay, 0, 0) < 500) continue;
    asteroids.push(makeAsteroid(ax, ay));
  }
  drones = [];
  planets.forEach(function (p) {
    for (var g = 0; g < p.guards; g++) {
      var a = (g / p.guards) * Math.PI * 2;
      drones.push(makeDrone(p.x + Math.cos(a) * (p.r + 160), p.y + Math.sin(a) * (p.r + 160), p));
    }
  });
  bullets = []; enemyBullets = []; pickups = []; particles = []; rings = [];
  stats = { artifacts: 0, dronesDestroyed: 0, oreMined: 0, timeSec: 0, won: false };
  elapsed = 0; fireCd = 0; shake = 0; landedPlanet = null;
  sonarT = 0; scanFlashT = 0; muzzleT = 0;
  discoveryLog = []; lastOreLog = -99;
  cam.x = ship.x; cam.y = ship.y;
  makeStars();
}
function toast(msg) {
  var el = document.getElementById("toast");
  el.textContent = msg; el.style.opacity = 1; toastTimer = 2.6;
}
function spawnParticles(x, y, n, color, speed, life, size) {
  for (var i = 0; i < n; i++) {
    var a = rand(0, Math.PI * 2), s = rand(speed * 0.3, speed);
    particles.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rand(life * 0.4, life), maxLife: life, color: color, size: rand(size * 0.5, size) });
  }
}
// Fast elongated sparks for weapon hits and explosions (drawn as streaks).
function spawnSparks(x, y, n, color, speed) {
  for (var i = 0; i < n; i++) {
    var a = rand(0, Math.PI * 2), s = rand(speed * 0.5, speed);
    particles.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rand(0.12, 0.3), maxLife: 0.3, color: color, size: rand(1.2, 2), streak: true });
  }
}
// Expanding shockwave ring (explosions, scans, artifact moments).
function spawnRing(x, y, color, maxR, life) {
  rings.push({ x: x, y: y, r: 6, maxR: maxR, life: life, maxLife: life, color: color });
}
