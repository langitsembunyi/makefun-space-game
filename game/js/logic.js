// NOVA DRIFT: Artifact Run — pure game logic.
// Math helpers, upgrade economy, damage, win and score rules. No DOM, no rendering:
// everything here is unit-tested headlessly in tests/logic-test.js.
"use strict";
/*LOGIC-START*/
// ---------- Pure game logic (unit-testable, no DOM) ----------
function dist2(ax, ay, bx, by) { var dx = ax - bx, dy = ay - by; return dx * dx + dy * dy; }
function dist(ax, ay, bx, by) { return Math.sqrt(dist2(ax, ay, bx, by)); }
function circlesCollide(ax, ay, ar, bx, by, br) { var r = ar + br; return dist2(ax, ay, bx, by) < r * r; }
function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }

var UPGRADE_TRACKS = {
  hull:   { name: "Hull Plating", costs: [20, 35, 55], desc: "+40 max hull" },
  engine: { name: "Ion Engine",   costs: [18, 32, 50], desc: "+18% thrust, +10% speed" },
  cannon: { name: "Pulse Cannon", costs: [22, 38, 60], desc: "+1 damage, faster fire" },
  cargo:  { name: "Cargo Bay",    costs: [12, 22, 36], desc: "+30 ore capacity" },
  fuel:   { name: "Fuel Cell",    costs: [14, 26, 42], desc: "+50 max energy" }
};
function upgradeCost(track, level) {
  var t = UPGRADE_TRACKS[track];
  if (!t || level < 0 || level >= t.costs.length) return null;
  return t.costs[level];
}
function canAfford(ore, cost) { return cost !== null && ore >= cost; }
function cargoCapacity(level) { return 40 + level * 30; }
function maxHull(level) { return 100 + level * 40; }
function maxEnergy(level) { return 100 + level * 50; }
function cannonDamage(level) { return 1 + level; }
function fireInterval(level) { return 0.22 - level * 0.035; }
function thrustPower(level) { return 260 * Math.pow(1.18, level); }
function maxSpeed(level) { return 300 * Math.pow(1.10, level); }
function repairCost(missingHull) { return Math.ceil(missingHull / 4); }
function applyDamage(hull, dmg) { return Math.max(0, hull - dmg); }
function isDestroyed(hull) { return hull <= 0; }
function artifactsComplete(collected, total) { return collected >= total; }
function checkWin(collected, total, shipX, shipY, beaconX, beaconY, beaconRadius) {
  return artifactsComplete(collected, total) && dist(shipX, shipY, beaconX, beaconY) < beaconRadius;
}
function computeScore(s) {
  var timeBonus = Math.max(0, 3600 - Math.floor(s.timeSec)) * 1;
  return s.artifacts * 1000 + s.dronesDestroyed * 100 + s.oreMined * 5 + (s.won ? timeBonus : 0);
}
function landingSpeedOk(speed) { return speed < 70; }
function oreFromAsteroid(radius, rand) { return Math.max(1, Math.round(radius / 9) + Math.floor(rand * 3)); }
/*LOGIC-END*/
