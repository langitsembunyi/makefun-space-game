// NOVA DRIFT: Artifact Run — landing on planets.
// The surface panel: collect the artifact, mine ore, repair, refuel free,
// and buy upgrades. Every action writes to the discovery log.
"use strict";

// ---------- Landing ----------
function openLanding(p) {
  landedPlanet = p; state = "landed";
  ship.vx = 0; ship.vy = 0;
  ship.energy = maxEnergy(upgrades.fuel);
  SFX.land();
  logDiscovery("Landed on " + p.name);
  refreshLanding();
  document.getElementById("landpanel").classList.remove("hidden");
}
function closeLanding() {
  landedPlanet = null; state = "play";
  document.getElementById("landpanel").classList.add("hidden");
  toast("Liftoff");
}
function refreshLanding() {
  var p = landedPlanet; if (!p) return;
  document.getElementById("lpName").textContent = p.name;
  document.getElementById("lpSub").textContent = p.sub + " · Ore " + ship.ore + "/" + cargoCapacity(upgrades.cargo) + " · Hull " + Math.round(ship.hull) + "/" + maxHull(upgrades.hull) + " · Artifacts " + ship.artifacts + "/" + TOTAL_ARTIFACTS;
  var artBtn = document.getElementById("lpCollect");
  document.getElementById("lpArtifact").textContent = p.hasArtifact ? "Artifact on surface" : "Artifact recovered";
  artBtn.disabled = !p.hasArtifact;
  artBtn.textContent = p.hasArtifact ? "COLLECT" : "DONE";
  var room = cargoCapacity(upgrades.cargo) - ship.ore;
  var mineBtn = document.getElementById("lpMine");
  document.getElementById("lpMineLbl").textContent = "Mine ore (reserve " + p.oreReserve + ")";
  mineBtn.disabled = p.oreReserve <= 0 || room <= 0;
  mineBtn.textContent = p.oreReserve <= 0 ? "DEPLETED" : (room <= 0 ? "CARGO FULL" : "MINE +10");
  var missing = maxHull(upgrades.hull) - ship.hull;
  var repBtn = document.getElementById("lpRepair");
  document.getElementById("lpRepairLbl").textContent = missing > 0 ? "Repair hull (" + repairCost(missing) + " ore)" : "Hull intact";
  repBtn.disabled = missing <= 0 || ship.ore < repairCost(missing);
  var box = document.getElementById("lpUpgrades");
  box.innerHTML = "";
  Object.keys(UPGRADE_TRACKS).forEach(function (key) {
    var t = UPGRADE_TRACKS[key], lvl = upgrades[key], cost = upgradeCost(key, lvl);
    var row = document.createElement("div"); row.className = "row";
    var pips = ""; for (var i = 0; i < 3; i++) pips += i < lvl ? "●" : "○";
    row.innerHTML = "<span class='lbl'>" + t.name + " " + pips + " <span style='color:#7d93bd;font-size:12px'>" + t.desc + "</span></span>";
    var btn = document.createElement("button");
    if (cost === null) { btn.textContent = "MAX"; btn.disabled = true; }
    else {
      btn.innerHTML = "BUY · <span class='cost'>" + cost + "</span>";
      btn.disabled = !canAfford(ship.ore, cost);
      btn.onclick = function () { buyUpgrade(key); };
    }
    row.appendChild(btn); box.appendChild(row);
  });
}
function buyUpgrade(key) {
  var cost = upgradeCost(key, upgrades[key]);
  if (!canAfford(ship.ore, cost)) { SFX.denied(); return; }
  ship.ore -= cost; upgrades[key]++;
  if (key === "hull") ship.hull += 40;
  if (key === "fuel") ship.energy = maxEnergy(upgrades.fuel);
  SFX.upgrade(); toast(UPGRADE_TRACKS[key].name + " Lv" + upgrades[key]);
  logDiscovery(UPGRADE_TRACKS[key].name + " Lv" + upgrades[key] + " installed");
  refreshLanding();
}

// ---------- Surface actions ----------
document.getElementById("lpCollect").onclick = function () {
  var p = landedPlanet; if (!p || !p.hasArtifact) return;
  p.hasArtifact = false; ship.artifacts++; stats.artifacts = ship.artifacts;
  SFX.artifact();
  spawnRing(ship.x, ship.y, "rgba(251,191,36,.9)", 220, 0.9);
  spawnParticles(ship.x, ship.y, 24, "#fbbf24", 150, 0.8, 3);
  logDiscovery("Artifact recovered — " + p.name);
  toast("Artifact recovered " + ship.artifacts + "/" + TOTAL_ARTIFACTS + (ship.artifacts >= TOTAL_ARTIFACTS ? " — return to beacon" : ""));
  refreshLanding();
};
document.getElementById("lpMine").onclick = function () {
  var p = landedPlanet; if (!p) return;
  var room = cargoCapacity(upgrades.cargo) - ship.ore;
  var take = Math.min(10, p.oreReserve, room);
  if (take <= 0) { SFX.denied(); return; }
  p.oreReserve -= take; ship.ore += take; stats.oreMined += take;
  logDiscovery("Ore mined +" + take + " — " + p.name);
  SFX.pickup(); refreshLanding();
};
document.getElementById("lpRepair").onclick = function () {
  var missing = maxHull(upgrades.hull) - ship.hull;
  var cost = repairCost(missing);
  if (missing <= 0 || ship.ore < cost) { SFX.denied(); return; }
  ship.ore -= cost; ship.hull = maxHull(upgrades.hull);
  logDiscovery("Hull repaired — " + landedPlanet.name);
  SFX.upgrade(); refreshLanding();
};
document.getElementById("lpTakeoff").onclick = closeLanding;
