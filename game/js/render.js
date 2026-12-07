// NOVA DRIFT: Artifact Run — rendering.
// Canvas 2D drawing: layered starfield and nebulas, detailed planets with
// artifact beacons, beacon station, ship with engine flame, drones, asteroids,
// tracers, particles, shockwave rings, a sonar sweep, the plotted route to the
// current objective, and the HUD with bars, range readout, minimap, edge
// arrows and the discovery log panel.
"use strict";

// ---------- Helpers ----------
function w2s(x, y) { return { x: x - cam.x + W / 2, y: y - cam.y + H / 2 }; }
function seededRand(seed) {
  var s = Math.floor(seed * 1000) % 2147483647;
  if (s <= 0) s += 2147483646;
  return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}
// The current navigation objective: nearest planet still holding an artifact,
// or the home beacon once all five are aboard.
function objectiveTarget() {
  if (ship.artifacts >= TOTAL_ARTIFACTS) return { x: beacon.x, y: beacon.y, name: "HOME BEACON", color: "#34d399", planet: null };
  var best = null, bd = 1e9;
  planets.forEach(function (p) {
    if (!p.hasArtifact) return;
    var d = dist(ship.x, ship.y, p.x, p.y);
    if (d < bd) { bd = d; best = p; }
  });
  return { x: best.x, y: best.y, name: best.name, color: "#fbbf24", planet: best };
}
function energyFrac() { return ship.energy / maxEnergy(upgrades.fuel); }
function lowEnergy() { return energyFrac() < 0.3; }
// Thrust range left in the tank, in metres (energy drains 7/s at full thrust).
function energyRange() { return Math.round(ship.energy / 7 * maxSpeed(upgrades.engine) / 10) * 10; }

// ---------- World drawing ----------
function drawPlanetSurface(p, s) {
  var rnd = seededRand(p.seed);
  ctx.save();
  ctx.beginPath(); ctx.arc(s.x, s.y, p.r, 0, Math.PI * 2); ctx.clip();
  // continents: clusters of overlapping landmasses in the mid tone
  ctx.globalAlpha = 0.5; ctx.fillStyle = p.c2;
  for (var c = 0; c < 4; c++) {
    var cx = s.x + (rnd() - 0.5) * p.r * 1.25, cy = s.y + (rnd() - 0.5) * p.r * 1.25;
    for (var b = 0; b < 5; b++) {
      ctx.beginPath();
      ctx.ellipse(cx + (rnd() - 0.5) * p.r * 0.4, cy + (rnd() - 0.5) * p.r * 0.3, p.r * (0.1 + rnd() * 0.16), p.r * (0.07 + rnd() * 0.1), rnd() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 0.35; ctx.fillStyle = p.c3;
  for (var d = 0; d < 6; d++) {
    ctx.beginPath();
    ctx.ellipse(s.x + (rnd() - 0.5) * p.r * 1.5, s.y + (rnd() - 0.5) * p.r * 1.5, p.r * (0.08 + rnd() * 0.14), p.r * (0.05 + rnd() * 0.08), rnd() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // craters: dark bowl with a lit rim
  for (var k = 0; k < 7; k++) {
    var kx = s.x + (rnd() - 0.5) * p.r * 1.45, ky = s.y + (rnd() - 0.5) * p.r * 1.45, kr = p.r * (0.05 + rnd() * 0.09);
    ctx.globalAlpha = 0.3; ctx.fillStyle = "#000";
    ctx.beginPath(); ctx.arc(kx, ky, kr, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 0.35; ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(kx, ky, kr, Math.PI * 0.9, Math.PI * 1.7); ctx.stroke();
  }
  // per-world character
  if (p.name === "EMBER") {
    ctx.globalAlpha = 0.85; ctx.strokeStyle = "#ffb020"; ctx.lineWidth = 2; ctx.shadowColor = "#f97316"; ctx.shadowBlur = 6;
    for (var l = 0; l < 4; l++) {
      var lx = s.x + (rnd() - 0.5) * p.r * 1.2, ly = s.y + (rnd() - 0.5) * p.r * 1.2;
      ctx.beginPath(); ctx.moveTo(lx, ly);
      for (var seg = 0; seg < 4; seg++) { lx += (rnd() - 0.5) * p.r * 0.35; ly += (rnd() - 0.5) * p.r * 0.3; ctx.lineTo(lx, ly); }
      ctx.stroke();
    }
    ctx.shadowBlur = 0;
  } else if (p.name === "VERDIA") {
    ctx.globalAlpha = 0.28; ctx.strokeStyle = "#ffffff"; ctx.lineWidth = p.r * 0.07; ctx.lineCap = "round";
    for (var w = 0; w < 4; w++) {
      var wy = s.y + (rnd() - 0.5) * p.r * 1.3;
      ctx.beginPath(); ctx.arc(s.x + (rnd() - 0.5) * p.r * 0.8, wy, p.r * (0.3 + rnd() * 0.3), rnd() * 2, rnd() * 2 + 1.6); ctx.stroke();
    }
    ctx.lineCap = "butt";
  } else if (p.name === "CRYON") {
    ctx.globalAlpha = 0.75; ctx.fillStyle = "#f0f9ff";
    ctx.beginPath(); ctx.ellipse(s.x, s.y - p.r * 0.92, p.r * 0.62, p.r * 0.22, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(s.x, s.y + p.r * 0.94, p.r * 0.5, p.r * 0.18, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 0.4; ctx.strokeStyle = "#e0f2fe"; ctx.lineWidth = 1.4;
    for (var f = 0; f < 5; f++) {
      var fx = s.x + (rnd() - 0.5) * p.r * 1.2, fy = s.y + (rnd() - 0.5) * p.r * 1.2;
      ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx + (rnd() - 0.5) * p.r * 0.5, fy + (rnd() - 0.5) * p.r * 0.5); ctx.stroke();
    }
  } else if (p.name === "AURUM") {
    ctx.globalAlpha = 0.22; ctx.strokeStyle = "#78350f"; ctx.lineWidth = p.r * 0.06;
    for (var g = 0; g < 5; g++) {
      var gy = s.y - p.r * 0.7 + g * p.r * 0.34;
      ctx.beginPath();
      ctx.moveTo(s.x - p.r, gy);
      ctx.bezierCurveTo(s.x - p.r * 0.3, gy + p.r * 0.12, s.x + p.r * 0.3, gy - p.r * 0.12, s.x + p.r, gy + p.r * 0.06);
      ctx.stroke();
    }
  } else if (p.name === "UMBRA") {
    ctx.globalAlpha = 0.5; ctx.strokeStyle = "#ddd6fe"; ctx.lineWidth = 2;
    ctx.beginPath();
    for (var t = 0; t < 40; t++) {
      var ang = t * 0.32, rr = p.r * 0.05 + t * p.r * 0.02;
      var px = s.x + Math.cos(ang) * rr, py = s.y + Math.sin(ang) * rr * 0.8;
      if (t === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.globalAlpha = 0.8; ctx.strokeStyle = "#a78bfa"; ctx.shadowColor = "#8b5cf6"; ctx.shadowBlur = 5;
    for (var v = 0; v < 3; v++) {
      var vx = s.x + (rnd() - 0.5) * p.r * 1.3, vy = s.y + (rnd() - 0.5) * p.r * 1.3;
      ctx.beginPath(); ctx.moveTo(vx, vy); ctx.lineTo(vx + (rnd() - 0.5) * p.r * 0.4, vy + (rnd() - 0.5) * p.r * 0.4); ctx.stroke();
    }
    ctx.shadowBlur = 0;
  }
  // specular highlight and terminator shadow
  ctx.globalAlpha = 0.3; ctx.fillStyle = "#fff";
  ctx.beginPath(); ctx.ellipse(s.x - p.r * 0.36, s.y - p.r * 0.42, p.r * 0.3, p.r * 0.14, -0.6, 0, Math.PI * 2); ctx.fill();
  var term = ctx.createLinearGradient(s.x - p.r * 0.2, s.y - p.r * 0.2, s.x + p.r * 0.95, s.y + p.r * 0.95);
  term.addColorStop(0, "rgba(0,0,10,0)"); term.addColorStop(0.62, "rgba(0,0,10,0)"); term.addColorStop(1, "rgba(0,0,12,.55)");
  ctx.globalAlpha = 1; ctx.fillStyle = term;
  ctx.fillRect(s.x - p.r, s.y - p.r, p.r * 2, p.r * 2);
  ctx.restore();
}
function drawPlanet(p) {
  var s = w2s(p.x, p.y);
  if (s.x < -p.r * 3 || s.x > W + p.r * 3 || s.y < -p.r * 3 || s.y > H + p.r * 3) return;
  var glow = ctx.createRadialGradient(s.x, s.y, p.r * 0.8, s.x, s.y, p.r * 2.1);
  glow.addColorStop(0, p.c2 + "66"); glow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(s.x, s.y, p.r * 2.1, 0, Math.PI * 2); ctx.fill();
  var g = ctx.createRadialGradient(s.x - p.r * 0.4, s.y - p.r * 0.4, p.r * 0.15, s.x, s.y, p.r);
  g.addColorStop(0, p.c1); g.addColorStop(0.55, p.c2); g.addColorStop(1, p.c3);
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(s.x, s.y, p.r, 0, Math.PI * 2); ctx.fill();
  drawPlanetSurface(p, s);
  // atmosphere rim on the lit side
  ctx.strokeStyle = p.c1; ctx.globalAlpha = 0.65; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(s.x, s.y, p.r + 1, Math.PI * 0.75, Math.PI * 1.65); ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = "rgba(255,255,255,.22)"; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(s.x, s.y, p.r, 0, Math.PI * 2); ctx.stroke();
  // artifact signal: unscanned planets broadcast expanding pulse rings
  if (p.hasArtifact && !p.scanned) {
    for (var i = 0; i < 2; i++) {
      var ph = ((elapsed * 0.45 + i * 0.5) % 1);
      ctx.globalAlpha = (1 - ph) * 0.5;
      ctx.strokeStyle = "#fbbf24"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(s.x, s.y, p.r + 12 + ph * 90, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  if (p.hasArtifact) {
    if (p.scanned) {
      ctx.strokeStyle = "rgba(251,191,36,.55)"; ctx.lineWidth = 1.5; ctx.setLineDash([7, 7]);
      ctx.beginPath(); ctx.arc(s.x, s.y, p.r + 16, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
    }
    var pulse = 1 + Math.sin(elapsed * 3) * 0.25;
    ctx.save(); ctx.translate(s.x, s.y - p.r - 24); ctx.rotate(elapsed * 1.2);
    ctx.fillStyle = "#fbbf24"; ctx.shadowColor = "#f59e0b"; ctx.shadowBlur = 14;
    var d = 8 * pulse;
    ctx.beginPath(); ctx.moveTo(0, -d); ctx.lineTo(d, 0); ctx.lineTo(0, d); ctx.lineTo(-d, 0); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = "rgba(219,231,255,.95)"; ctx.font = "800 14px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
  ctx.fillText(p.name, s.x, s.y + p.r + 24);
  ctx.fillStyle = "rgba(143,184,255,.75)"; ctx.font = "600 10px 'Segoe UI', sans-serif";
  ctx.fillText(p.hasArtifact ? (p.scanned ? "ARTIFACT SIGNAL" : "SIGNAL DETECTED") : "ARTIFACT RECOVERED", s.x, s.y + p.r + 39);
}
function drawBeacon() {
  var s = w2s(beacon.x, beacon.y);
  var pulse = 1 + Math.sin(elapsed * 2) * 0.06;
  var glow = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, beacon.r * 1.6);
  glow.addColorStop(0, "rgba(52,211,153,.20)"); glow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(s.x, s.y, beacon.r * 1.6, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(52,211,153,.55)"; ctx.lineWidth = 2;
  ctx.setLineDash([10, 8]);
  ctx.beginPath(); ctx.arc(s.x, s.y, beacon.r * pulse, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  // rotating docking ring
  ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(elapsed * 0.3);
  ctx.strokeStyle = "rgba(148,163,184,.8)"; ctx.lineWidth = 3;
  for (var i = 0; i < 4; i++) {
    ctx.beginPath(); ctx.arc(0, 0, 44, i * Math.PI / 2 + 0.2, i * Math.PI / 2 + 1.2); ctx.stroke();
  }
  ctx.restore();
  // station
  ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(elapsed * 0.15);
  ctx.fillStyle = "#94a3b8";
  ctx.fillRect(-28, -6, 56, 12); ctx.fillRect(-6, -28, 12, 56);
  ctx.fillStyle = "#cbd5e1";
  ctx.fillRect(-28, -6, 56, 3); ctx.fillRect(-6, -28, 3, 56);
  ctx.fillStyle = "#34d399"; ctx.shadowColor = "#34d399"; ctx.shadowBlur = 16;
  ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = Math.floor(elapsed * 2) % 2 === 0 ? "#fbbf24" : "#92400e";
  ctx.beginPath(); ctx.arc(-28, 0, 3, 0, Math.PI * 2); ctx.arc(28, 0, 3, 0, Math.PI * 2); ctx.arc(0, -28, 3, 0, Math.PI * 2); ctx.arc(0, 28, 3, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.fillStyle = "rgba(167,243,201,.95)"; ctx.font = "800 13px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
  ctx.fillText("HOME BEACON", s.x, s.y + beacon.r + 22);
}
function drawShip() {
  var s = w2s(ship.x, ship.y);
  if (ship.invuln > 0 && Math.floor(elapsed * 18) % 2 === 0) ctx.globalAlpha = 0.45;
  ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(ship.angle);
  ctx.scale(1.45, 1.45);
  // engine flame, opposite the thrust direction (ship nose is +x)
  var flameLen = ship.thrusting ? 16 + Math.sin(elapsed * 40) * 4 + Math.random() * 3 : 5 + Math.sin(elapsed * 6) * 1.5;
  var fg = ctx.createLinearGradient(-10, 0, -10 - flameLen, 0);
  fg.addColorStop(0, "rgba(224,242,254,.95)"); fg.addColorStop(0.35, "rgba(125,211,252,.8)"); fg.addColorStop(1, "rgba(59,130,246,0)");
  ctx.fillStyle = fg;
  ctx.beginPath();
  ctx.moveTo(-9, -3.4); ctx.lineTo(-10 - flameLen, 0); ctx.lineTo(-9, 3.4); ctx.closePath(); ctx.fill();
  // swept wings
  ctx.fillStyle = "#64748b";
  ctx.beginPath(); ctx.moveTo(2, -3); ctx.lineTo(-13, -13); ctx.lineTo(-16, -12); ctx.lineTo(-9, -2); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(2, 3); ctx.lineTo(-13, 13); ctx.lineTo(-16, 12); ctx.lineTo(-9, 2); ctx.closePath(); ctx.fill();
  // fuselage
  ctx.shadowColor = "#4da3ff"; ctx.shadowBlur = 14;
  var hull = ctx.createLinearGradient(0, -8, 0, 8);
  hull.addColorStop(0, "#f1f5f9"); hull.addColorStop(0.5, "#cbd5e1"); hull.addColorStop(1, "#94a3b8");
  ctx.fillStyle = hull;
  ctx.beginPath(); ctx.moveTo(21, 0); ctx.lineTo(6, -6.5); ctx.lineTo(-11, -5); ctx.lineTo(-8, 0); ctx.lineTo(-11, 5); ctx.lineTo(6, 6.5); ctx.closePath(); ctx.fill();
  ctx.shadowBlur = 0;
  // accent stripe and panel lines
  ctx.fillStyle = "#2563eb";
  ctx.beginPath(); ctx.moveTo(10, -3.4); ctx.lineTo(-6, -2.4); ctx.lineTo(-6, 2.4); ctx.lineTo(10, 3.4); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(30,41,59,.5)"; ctx.lineWidth = 0.7;
  ctx.beginPath(); ctx.moveTo(14, -2); ctx.lineTo(14, 2); ctx.moveTo(0, -5); ctx.lineTo(0, 5); ctx.stroke();
  // cockpit canopy
  var canopy = ctx.createRadialGradient(7, -1, 0.5, 7, 0, 4.5);
  canopy.addColorStop(0, "#e0f2fe"); canopy.addColorStop(1, "#0284c7");
  ctx.fillStyle = canopy;
  ctx.beginPath(); ctx.ellipse(7, 0, 5, 2.8, 0, 0, Math.PI * 2); ctx.fill();
  // wingtip lights
  ctx.fillStyle = "#ef4444"; ctx.beginPath(); ctx.arc(-14.5, -12.4, 1.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#22c55e"; ctx.beginPath(); ctx.arc(-14.5, 12.4, 1.4, 0, Math.PI * 2); ctx.fill();
  // muzzle flash
  if (muzzleT > 0) {
    ctx.fillStyle = "rgba(254,240,138,.95)"; ctx.shadowColor = "#facc15"; ctx.shadowBlur = 18;
    ctx.beginPath();
    for (var i = 0; i < 8; i++) {
      var a = i * Math.PI / 4 + elapsed * 30, rr = i % 2 === 0 ? 9 : 3.5;
      var mx2 = 22 + Math.cos(a) * rr, my2 = Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(mx2, my2); else ctx.lineTo(mx2, my2);
    }
    ctx.closePath(); ctx.fill(); ctx.shadowBlur = 0;
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}
function drawDrone(d) {
  var s = w2s(d.x, d.y);
  ctx.save(); ctx.translate(s.x, s.y);
  ctx.rotate(Math.atan2(ship.y - d.y, ship.x - d.x));
  ctx.scale(1.3, 1.3);
  // rotating guard ring
  ctx.save(); ctx.rotate(elapsed * 2.4 + d.phase);
  ctx.strokeStyle = "rgba(251,113,133,.65)"; ctx.lineWidth = 2;
  for (var i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.arc(0, 0, 15, i * 2.1, i * 2.1 + 1.1); ctx.stroke();
  }
  ctx.restore();
  ctx.shadowColor = "#f43f5e"; ctx.shadowBlur = 10;
  var body = ctx.createLinearGradient(0, -9, 0, 9);
  body.addColorStop(0, "#9f1239"); body.addColorStop(1, "#4c0519");
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.moveTo(17, 0); ctx.lineTo(2, -8); ctx.lineTo(-12, -9); ctx.lineTo(-15, 0); ctx.lineTo(-12, 9); ctx.lineTo(2, 8); ctx.closePath(); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = "rgba(254,205,211,.5)"; ctx.lineWidth = 0.8;
  ctx.beginPath(); ctx.moveTo(17, 0); ctx.lineTo(2, -8); ctx.lineTo(-12, -9); ctx.lineTo(-15, 0); ctx.lineTo(-12, 9); ctx.lineTo(2, 8); ctx.closePath(); ctx.stroke();
  // pulsing eye
  var eye = 3.4 + Math.sin(elapsed * 5 + d.phase) * 0.8;
  ctx.fillStyle = "#fb7185"; ctx.shadowColor = "#f43f5e"; ctx.shadowBlur = 10;
  ctx.beginPath(); ctx.arc(5, 0, eye, 0, Math.PI * 2); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#fff1f2"; ctx.beginPath(); ctx.arc(6.2, -1, 1.2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  if (d.hp < 3) {
    ctx.fillStyle = "rgba(0,0,0,.55)"; ctx.fillRect(s.x - 16, s.y - 28, 32, 5);
    ctx.fillStyle = "#fb7185"; ctx.fillRect(s.x - 16, s.y - 28, 32 * (d.hp / 3), 5);
    ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.strokeRect(s.x - 16, s.y - 28, 32, 5);
  }
}
function drawAsteroid(a) {
  var s = w2s(a.x, a.y);
  if (s.x < -90 || s.x > W + 90 || s.y < -90 || s.y > H + 90) return;
  ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(a.rot);
  var rock = ctx.createLinearGradient(-a.r, -a.r, a.r, a.r);
  rock.addColorStop(0, "#8a7a66"); rock.addColorStop(0.55, "#6b5d4f"); rock.addColorStop(1, "#453a2f");
  ctx.fillStyle = rock; ctx.strokeStyle = "#b3a189"; ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (var i = 0; i < a.verts.length; i++) {
    var ang = (i / a.verts.length) * Math.PI * 2;
    var rr = a.r * a.verts[i];
    if (i === 0) ctx.moveTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
    else ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
  }
  ctx.closePath(); ctx.fill();
  ctx.save(); ctx.clip();
  a.craters.forEach(function (c) {
    ctx.fillStyle = "rgba(20,14,8,.45)";
    ctx.beginPath(); ctx.arc(c.dx * a.r, c.dy * a.r, c.r * a.r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(255,240,214,.35)"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(c.dx * a.r, c.dy * a.r, c.r * a.r, Math.PI * 0.9, Math.PI * 1.7); ctx.stroke();
  });
  if (a.oreRich) {
    ctx.fillStyle = "#fbbf24"; ctx.shadowColor = "#f59e0b"; ctx.shadowBlur = 4;
    for (var f = 0; f < 4; f++) {
      var fa = f * 1.7 + a.r;
      ctx.fillRect(Math.cos(fa) * a.r * 0.45 - 1.5, Math.sin(fa) * a.r * 0.45 - 1.5, 3, 3);
    }
    ctx.shadowBlur = 0;
  }
  ctx.restore();
  ctx.beginPath();
  for (var j = 0; j < a.verts.length; j++) {
    var ang2 = (j / a.verts.length) * Math.PI * 2;
    var rr2 = a.r * a.verts[j];
    if (j === 0) ctx.moveTo(Math.cos(ang2) * rr2, Math.sin(ang2) * rr2);
    else ctx.lineTo(Math.cos(ang2) * rr2, Math.sin(ang2) * rr2);
  }
  ctx.closePath(); ctx.stroke();
  ctx.restore();
}
function drawRoute() {
  var t = objectiveTarget();
  var d = dist(ship.x, ship.y, t.x, t.y);
  if (d < 320) return;
  var a = w2s(ship.x, ship.y), b = w2s(t.x, t.y);
  ctx.save();
  ctx.strokeStyle = t.color; ctx.globalAlpha = 0.34; ctx.lineWidth = 2;
  ctx.setLineDash([12, 10]); ctx.lineDashOffset = -elapsed * 30;
  ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  ctx.setLineDash([]);
  // range rings along the route, one per 500 m
  ctx.globalAlpha = 0.2;
  for (var m = 500; m < d; m += 500) {
    var f = m / d;
    ctx.beginPath(); ctx.arc(a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f, 5, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}
function drawSonar() {
  if (state !== "play") return;
  var s = w2s(ship.x, ship.y);
  var ph = sonarT / 2.6;
  ctx.strokeStyle = "rgba(125,211,252,.5)"; ctx.lineWidth = 1.5;
  ctx.globalAlpha = (1 - ph) * 0.4;
  ctx.beginPath(); ctx.arc(s.x, s.y, 30 + ph * 490, 0, Math.PI * 2); ctx.stroke();
  ctx.globalAlpha = 1;
  if (scanFlashT > 0) {
    ctx.strokeStyle = "rgba(125,211,252,.9)"; ctx.lineWidth = 2.5;
    ctx.globalAlpha = scanFlashT;
    ctx.beginPath(); ctx.arc(s.x, s.y, 40 + (0.9 - scanFlashT) * 120, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

// ---------- HUD ----------
function bar(x, y, w, h, frac, color, label, pulse) {
  ctx.fillStyle = "rgba(10,18,38,.78)"; ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = "#1e293b"; ctx.fillRect(x, y, w, h);
  ctx.globalAlpha = pulse ? 0.65 + 0.35 * Math.sin(elapsed * 8) : 1;
  ctx.fillStyle = color; ctx.fillRect(x, y, w * clamp(frac, 0, 1), h);
  ctx.globalAlpha = 1;
  ctx.strokeStyle = "rgba(125,211,252,.35)"; ctx.lineWidth = 1; ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = "#dbe7ff"; ctx.font = "700 11px 'Segoe UI', sans-serif"; ctx.textAlign = "left";
  ctx.fillText(label, x, y - 6);
}
function drawDiscoveryLog() {
  var w = 312, x = 20, lineH = 17;
  var shown = discoveryLog.slice(-6);
  var h = 30 + Math.max(1, shown.length) * lineH + 8;
  var y = H - h - 20;
  ctx.fillStyle = "rgba(6,12,28,.86)"; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = "#2b4a7f"; ctx.lineWidth = 1; ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = "#8fb8ff"; ctx.font = "700 11px 'Segoe UI', sans-serif"; ctx.textAlign = "left";
  ctx.fillText("DISCOVERY LOG", x + 12, y + 20);
  ctx.font = "600 12px 'Segoe UI', sans-serif";
  if (!shown.length) {
    ctx.fillStyle = "#64748b"; ctx.fillText("No discoveries yet", x + 52, y + 40);
    return;
  }
  shown.slice().reverse().forEach(function (e, i) {
    var mm = Math.floor(e.t / 60), ss = Math.floor(e.t % 60);
    ctx.fillStyle = "#64748b";
    ctx.fillText(mm + ":" + (ss < 10 ? "0" : "") + ss, x + 12, y + 40 + i * lineH);
    ctx.fillStyle = i === 0 ? "#fef3c7" : "#dbe7ff";
    ctx.fillText(e.text, x + 52, y + 40 + i * lineH);
  });
}
function drawHUD() {
  var ef = energyFrac();
  bar(24, 34, 200, 13, ship.hull / maxHull(upgrades.hull), ship.hull < 30 ? "#ef4444" : "#22c55e", "HULL " + Math.ceil(ship.hull) + "/" + maxHull(upgrades.hull), ship.hull < 30);
  bar(24, 66, 200, 13, ef, ef < 0.3 ? "#ef4444" : (ef < 0.55 ? "#f59e0b" : "#38bdf8"), "ENERGY " + Math.floor(ship.energy) + "/" + maxEnergy(upgrades.fuel), ef < 0.3);
  ctx.font = "700 11px 'Segoe UI', sans-serif"; ctx.textAlign = "left";
  ctx.fillStyle = lowEnergy() ? "#fca5a5" : "#7dd3fc";
  ctx.fillText("RANGE ~" + energyRange() + "m" + (lowEnergy() ? "  ·  LAND TO REFUEL" : ""), 24, 96);
  ctx.font = "700 14px 'Segoe UI', sans-serif";
  ctx.fillStyle = "#fbbf24";
  ctx.fillText("ORE " + ship.ore + "/" + cargoCapacity(upgrades.cargo), 24, 120);
  ctx.fillStyle = "#fbbf24";
  var art = "ARTIFACTS ";
  ctx.fillText(art, 24, 142);
  for (var i = 0; i < TOTAL_ARTIFACTS; i++) {
    ctx.save(); ctx.translate(24 + ctx.measureText(art).width + 12 + i * 22, 137); ctx.rotate(Math.PI / 4);
    ctx.fillStyle = i < ship.artifacts ? "#fbbf24" : "rgba(251,191,36,.25)";
    if (i < ship.artifacts) { ctx.shadowColor = "#f59e0b"; ctx.shadowBlur = 6; }
    ctx.fillRect(-5, -5, 10, 10); ctx.restore();
  }
  // objective with live target and distance
  var t = objectiveTarget();
  var td = Math.round(dist(ship.x, ship.y, t.x, t.y));
  ctx.textAlign = "center"; ctx.font = "800 15px 'Segoe UI', sans-serif";
  ctx.fillStyle = "rgba(219,231,255,.95)";
  var obj = ship.artifacts >= TOTAL_ARTIFACTS
    ? "5/5 artifacts — HOME BEACON " + td + "m"
    : ship.artifacts + "/5 artifacts — " + t.name + " signal " + td + "m";
  ctx.fillText(obj, W / 2, 30);
  var mm = Math.floor(elapsed / 60), ss = Math.floor(elapsed % 60);
  ctx.font = "600 13px 'Segoe UI', sans-serif"; ctx.fillStyle = "#8fb8ff";
  ctx.fillText(mm + ":" + (ss < 10 ? "0" : "") + ss, W / 2, 50);
  if (lowEnergy() && state === "play") {
    ctx.font = "800 14px 'Segoe UI', sans-serif";
    ctx.globalAlpha = 0.7 + 0.3 * Math.sin(elapsed * 6);
    ctx.fillStyle = "#fca5a5";
    var np = nearestPlanet();
    ctx.fillText("⚠ LOW ENERGY — " + np.planet.name + " refuel " + Math.round(np.edgeDist) + "m", W / 2, 72);
    ctx.globalAlpha = 1;
  }
  if (muted && !shotMode) { ctx.textAlign = "right"; ctx.fillText("MUTED [M]", W - 24, 30); }
  // land prompt
  if (state === "play") {
    var p = canLand();
    if (p) {
      ctx.textAlign = "center"; ctx.font = "800 17px 'Segoe UI', sans-serif"; ctx.fillStyle = "#a7f3c9";
      ctx.fillText("[E] LAND ON " + p.name, W / 2, H - 44);
    } else {
      var np2 = nearestPlanet();
      if (np2.edgeDist < 60) {
        ctx.textAlign = "center"; ctx.font = "700 14px 'Segoe UI', sans-serif"; ctx.fillStyle = "#fca5a5";
        ctx.fillText("Slow down to land", W / 2, H - 44);
      }
    }
  }
  drawMinimap();
  drawEdgeArrows();
  drawDiscoveryLog();
}
function drawMinimap() {
  var mw = 150, mh = 150, mx = W - mw - 20, my = H - mh - 20;
  ctx.fillStyle = "rgba(6,12,28,.82)"; ctx.fillRect(mx, my, mw, mh);
  ctx.strokeStyle = "#2b4a7f"; ctx.strokeRect(mx, my, mw, mh);
  function mp(x, y) { return { x: mx + (x / WORLD + 0.5) * mw, y: my + (y / WORLD + 0.5) * mh }; }
  var s = mp(ship.x, ship.y);
  var t = objectiveTarget();
  var tp = mp(t.x, t.y);
  ctx.strokeStyle = t.color; ctx.globalAlpha = 0.6; ctx.setLineDash([3, 3]);
  ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(tp.x, tp.y); ctx.stroke();
  ctx.setLineDash([]); ctx.globalAlpha = 1;
  var b = mp(beacon.x, beacon.y);
  ctx.fillStyle = "#34d399"; ctx.beginPath(); ctx.arc(b.x, b.y, 3.5, 0, Math.PI * 2); ctx.fill();
  planets.forEach(function (p) {
    var q = mp(p.x, p.y);
    ctx.fillStyle = p.c2;
    ctx.beginPath(); ctx.arc(q.x, q.y, 4.5, 0, Math.PI * 2); ctx.fill();
    if (p.hasArtifact) {
      ctx.strokeStyle = "#fbbf24"; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(q.x, q.y, 6.5, 0, Math.PI * 2); ctx.stroke();
    }
  });
  ctx.strokeStyle = "rgba(125,211,252,.5)"; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(s.x, s.y, 520 / WORLD * mw, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(s.x, s.y, 3, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#4da3ff"; ctx.beginPath();
  ctx.moveTo(s.x, s.y); ctx.lineTo(s.x + Math.cos(ship.angle) * 9, s.y + Math.sin(ship.angle) * 9); ctx.stroke();
}
function drawEdgeArrows() {
  var targets = [];
  if (ship.artifacts >= TOTAL_ARTIFACTS) targets.push({ x: beacon.x, y: beacon.y, c: "#34d399", label: "BEACON" });
  else planets.forEach(function (p) { if (p.hasArtifact) targets.push({ x: p.x, y: p.y, c: "#fbbf24", label: p.name }); });
  if (lowEnergy()) {
    var np = nearestPlanet();
    targets.push({ x: np.planet.x, y: np.planet.y, c: "#38bdf8", label: "REFUEL " + np.planet.name });
  }
  targets.forEach(function (t) {
    var s = w2s(t.x, t.y);
    if (s.x > 40 && s.x < W - 40 && s.y > 40 && s.y < H - 40) return;
    var cx = clamp(s.x, 44, W - 44), cy = clamp(s.y, 44, H - 44);
    if (cx < 260 && cy < 170) cy = 170; // keep clear of top-left HUD
    if (cx < 360 && cy > H - 200) cy = H - 212; // keep clear of the discovery log
    if (cx > W - 210 && cy > H - 210) cy = H - 212; // keep clear of the minimap
    var ang = Math.atan2(s.y - H / 2, s.x - W / 2);
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang);
    ctx.fillStyle = t.c;
    ctx.beginPath(); ctx.moveTo(13, 0); ctx.lineTo(-8, 7.5); ctx.lineTo(-8, -7.5); ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.fillStyle = t.c; ctx.font = "700 10px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
    ctx.fillText(t.label + " " + Math.round(dist(ship.x, ship.y, t.x, t.y)), cx, cy + 22);
  });
}

// ---------- Frame ----------
function render() {
  var bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#060a1c"); bg.addColorStop(0.5, "#04060f"); bg.addColorStop(1, "#03040c");
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  var shx = shake ? rand(-shake, shake) : 0, shy = shake ? rand(-shake, shake) : 0;
  ctx.save(); ctx.translate(shx, shy);
  // nebulas: layered blobs for an irregular cloud
  nebulas.forEach(function (n) {
    var s = { x: n.x - cam.x * 0.35 + W / 2, y: n.y - cam.y * 0.35 + H / 2 };
    if (s.x < -n.r * 1.4 || s.x > W + n.r * 1.4 || s.y < -n.r * 1.4 || s.y > H + n.r * 1.4) return;
    n.blobs.forEach(function (bl) {
      var g = ctx.createRadialGradient(s.x + bl.dx, s.y + bl.dy, 0, s.x + bl.dx, s.y + bl.dy, n.r * bl.r);
      g.addColorStop(0, n.c); g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(s.x + bl.dx, s.y + bl.dy, n.r * bl.r, 0, Math.PI * 2); ctx.fill();
    });
  });
  // stars
  stars.forEach(function (layer) {
    layer.arr.forEach(function (st) {
      var x = ((st.x - cam.x * layer.par) % (W + 40) + W + 40) % (W + 40) - 20;
      var y = ((st.y - cam.y * layer.par) % (H + 40) + H + 40) % (H + 40) - 20;
      var tw = 0.6 + 0.4 * Math.sin(elapsed * 2 + st.tw);
      ctx.globalAlpha = tw * (0.35 + layer.par * 0.65);
      ctx.fillStyle = st.c;
      ctx.fillRect(x, y, st.s, st.s);
      if (st.bright) {
        ctx.globalAlpha *= 0.7;
        ctx.fillRect(x - st.s * 2.2, y + st.s * 0.3, st.s * 5.4, 1);
        ctx.fillRect(x + st.s * 0.3, y - st.s * 2.2, 1, st.s * 5.4);
      }
    });
  });
  ctx.globalAlpha = 1;
  // world border
  var tl = w2s(-WORLD / 2, -WORLD / 2), br = w2s(WORLD / 2, WORLD / 2);
  ctx.strokeStyle = "rgba(59,130,246,.35)"; ctx.lineWidth = 2;
  ctx.strokeRect(tl.x, tl.y, br.x - tl.x, br.y - tl.y);
  drawBeacon();
  planets.forEach(drawPlanet);
  if (state === "play") drawRoute();
  asteroids.forEach(drawAsteroid);
  pickups.forEach(function (p) {
    var s = w2s(p.x, p.y);
    var pr = 5 + Math.sin(elapsed * 4 + p.x * 0.1) * 1.2;
    ctx.strokeStyle = "rgba(251,191,36,.5)"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(s.x, s.y, pr + 4, 0, Math.PI * 2); ctx.stroke();
    ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(elapsed * 2 + p.x);
    ctx.fillStyle = "#fbbf24"; ctx.shadowColor = "#f59e0b"; ctx.shadowBlur = 9;
    ctx.beginPath(); ctx.moveTo(0, -pr); ctx.lineTo(pr * 0.7, 0); ctx.lineTo(0, pr); ctx.lineTo(-pr * 0.7, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#fef3c7"; ctx.fillRect(-1.2, -1.2, 2.4, 2.4);
    ctx.restore();
  });
  drones.forEach(drawDrone);
  bullets.forEach(function (b) {
    var s = w2s(b.x, b.y);
    var tx = s.x - b.vx * 0.035, ty = s.y - b.vy * 0.035;
    var tg = ctx.createLinearGradient(tx, ty, s.x, s.y);
    tg.addColorStop(0, "rgba(56,189,248,0)"); tg.addColorStop(1, "rgba(186,230,253,.95)");
    ctx.strokeStyle = tg; ctx.lineWidth = 3; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(s.x, s.y); ctx.stroke();
    ctx.fillStyle = "#e0f2fe"; ctx.shadowColor = "#38bdf8"; ctx.shadowBlur = 9;
    ctx.beginPath(); ctx.arc(s.x, s.y, 2.6, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
  });
  enemyBullets.forEach(function (b) {
    var s = w2s(b.x, b.y);
    var tx = s.x - b.vx * 0.03, ty = s.y - b.vy * 0.03;
    var tg = ctx.createLinearGradient(tx, ty, s.x, s.y);
    tg.addColorStop(0, "rgba(244,63,94,0)"); tg.addColorStop(1, "rgba(254,205,211,.95)");
    ctx.strokeStyle = tg; ctx.lineWidth = 3; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(s.x, s.y); ctx.stroke();
    ctx.fillStyle = "#fb7185"; ctx.shadowColor = "#f43f5e"; ctx.shadowBlur = 9;
    ctx.beginPath(); ctx.arc(s.x, s.y, 3.2, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
  });
  ctx.lineCap = "butt";
  rings.forEach(function (r) {
    var s = w2s(r.x, r.y);
    ctx.globalAlpha = clamp(r.life / r.maxLife, 0, 1) * 0.8;
    ctx.strokeStyle = r.color; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(s.x, s.y, r.r, 0, Math.PI * 2); ctx.stroke();
  });
  ctx.globalAlpha = 1;
  particles.forEach(function (p) {
    var s = w2s(p.x, p.y);
    ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
    ctx.fillStyle = p.color; ctx.strokeStyle = p.color;
    if (p.streak) {
      ctx.lineWidth = p.size; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(s.x - p.vx * 0.03, s.y - p.vy * 0.03); ctx.lineTo(s.x, s.y); ctx.stroke();
      ctx.lineCap = "butt";
    } else {
      ctx.beginPath(); ctx.arc(s.x, s.y, p.size, 0, Math.PI * 2); ctx.fill();
    }
  });
  ctx.globalAlpha = 1;
  if (state === "play" || state === "paused" || state === "end") { drawSonar(); drawShip(); }
  ctx.restore();
  // vignette
  var vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.42, W / 2, H / 2, Math.max(W, H) * 0.75);
  vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,5,.5)");
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  if (state === "play" || state === "landed" || state === "paused") drawHUD();
  // crosshair
  if (state === "play") {
    ctx.strokeStyle = "rgba(125,211,252,.9)"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(mouse.x, mouse.y, 9, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(mouse.x - 14, mouse.y); ctx.lineTo(mouse.x - 5, mouse.y);
    ctx.moveTo(mouse.x + 5, mouse.y); ctx.lineTo(mouse.x + 14, mouse.y);
    ctx.moveTo(mouse.x, mouse.y - 14); ctx.lineTo(mouse.x, mouse.y - 5);
    ctx.moveTo(mouse.x, mouse.y + 5); ctx.lineTo(mouse.x, mouse.y + 14);
    ctx.stroke();
  }
}
