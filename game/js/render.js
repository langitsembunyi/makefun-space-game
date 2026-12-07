// NOVA DRIFT: Artifact Run — rendering.
// Canvas 2D drawing: starfield and nebulas, planets, beacon, ship, drones,
// asteroids, particles, and the HUD with bars, minimap, edge arrows and the
// discovery log panel.
"use strict";

// ---------- World drawing ----------
function w2s(x, y) { return { x: x - cam.x + W / 2, y: y - cam.y + H / 2 }; }
function drawPlanet(p) {
  var s = w2s(p.x, p.y);
  if (s.x < -p.r * 2 || s.x > W + p.r * 2 || s.y < -p.r * 2 || s.y > H + p.r * 2) return;
  var glow = ctx.createRadialGradient(s.x, s.y, p.r * 0.8, s.x, s.y, p.r * 1.9);
  glow.addColorStop(0, p.c2 + "55"); glow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(s.x, s.y, p.r * 1.9, 0, Math.PI * 2); ctx.fill();
  var g = ctx.createRadialGradient(s.x - p.r * 0.4, s.y - p.r * 0.4, p.r * 0.15, s.x, s.y, p.r);
  g.addColorStop(0, p.c1); g.addColorStop(0.55, p.c2); g.addColorStop(1, p.c3);
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(s.x, s.y, p.r, 0, Math.PI * 2); ctx.fill();
  // surface detail
  ctx.save();
  ctx.beginPath(); ctx.arc(s.x, s.y, p.r, 0, Math.PI * 2); ctx.clip();
  ctx.globalAlpha = 0.18; ctx.fillStyle = "#000";
  for (var i = 0; i < 5; i++) {
    var bx = s.x + Math.sin(p.seed + i * 2.3) * p.r * 0.6;
    var by = s.y + Math.cos(p.seed * 1.7 + i * 1.9) * p.r * 0.55;
    ctx.beginPath(); ctx.ellipse(bx, by, p.r * (0.22 + (i % 3) * 0.08), p.r * 0.1, i, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 0.25; ctx.fillStyle = "#fff";
  ctx.beginPath(); ctx.ellipse(s.x - p.r * 0.35, s.y - p.r * 0.4, p.r * 0.3, p.r * 0.14, -0.6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = "rgba(255,255,255,.25)"; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(s.x, s.y, p.r, 0, Math.PI * 2); ctx.stroke();
  // artifact marker
  if (p.hasArtifact) {
    var pulse = 1 + Math.sin(elapsed * 3) * 0.25;
    ctx.save(); ctx.translate(s.x, s.y - p.r - 22); ctx.rotate(elapsed * 1.2);
    ctx.fillStyle = "#fbbf24"; ctx.shadowColor = "#f59e0b"; ctx.shadowBlur = 12;
    var d = 7 * pulse;
    ctx.beginPath(); ctx.moveTo(0, -d); ctx.lineTo(d, 0); ctx.lineTo(0, d); ctx.lineTo(-d, 0); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = "rgba(219,231,255,.9)"; ctx.font = "700 13px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
  ctx.fillText(p.name, s.x, s.y + p.r + 22);
}
function drawBeacon() {
  var s = w2s(beacon.x, beacon.y);
  var pulse = 1 + Math.sin(elapsed * 2) * 0.06;
  ctx.strokeStyle = "rgba(52,211,153,.5)"; ctx.lineWidth = 2;
  ctx.setLineDash([10, 8]);
  ctx.beginPath(); ctx.arc(s.x, s.y, beacon.r * pulse, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  // station
  ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(elapsed * 0.15);
  ctx.fillStyle = "#94a3b8";
  ctx.fillRect(-26, -6, 52, 12); ctx.fillRect(-6, -26, 12, 52);
  ctx.fillStyle = "#34d399"; ctx.shadowColor = "#34d399"; ctx.shadowBlur = 14;
  ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.fillStyle = "rgba(167,243,201,.95)"; ctx.font = "700 13px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
  ctx.fillText("HOME BEACON", s.x, s.y + beacon.r + 22);
}
function drawShip() {
  var s = w2s(ship.x, ship.y);
  if (ship.invuln > 0 && Math.floor(elapsed * 18) % 2 === 0) ctx.globalAlpha = 0.45;
  ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(ship.angle);
  ctx.shadowColor = "#4da3ff"; ctx.shadowBlur = 14;
  ctx.fillStyle = "#e2e8f0";
  ctx.beginPath(); ctx.moveTo(20, 0); ctx.lineTo(-12, 11); ctx.lineTo(-7, 0); ctx.lineTo(-12, -11); ctx.closePath(); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#3b82f6";
  ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(-6, 5); ctx.lineTo(-6, -5); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#fbbf24";
  ctx.beginPath(); ctx.arc(3, 0, 3.2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.globalAlpha = 1;
}
function drawDrone(d) {
  var s = w2s(d.x, d.y);
  ctx.save(); ctx.translate(s.x, s.y);
  ctx.rotate(Math.atan2(ship.y - d.y, ship.x - d.x));
  ctx.shadowColor = "#f43f5e"; ctx.shadowBlur = 10;
  ctx.fillStyle = "#881337";
  ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(-10, 10); ctx.lineTo(-14, 0); ctx.lineTo(-10, -10); ctx.closePath(); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#fb7185";
  ctx.beginPath(); ctx.arc(4, 0, 4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  if (d.hp < 3) {
    ctx.fillStyle = "rgba(0,0,0,.5)"; ctx.fillRect(s.x - 14, s.y - 24, 28, 4);
    ctx.fillStyle = "#fb7185"; ctx.fillRect(s.x - 14, s.y - 24, 28 * (d.hp / 3), 4);
  }
}
function drawAsteroid(a) {
  var s = w2s(a.x, a.y);
  if (s.x < -80 || s.x > W + 80 || s.y < -80 || s.y > H + 80) return;
  ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(a.rot);
  ctx.fillStyle = "#6b5d4f"; ctx.strokeStyle = "#a08b74"; ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (var i = 0; i < a.verts.length; i++) {
    var ang = (i / a.verts.length) * Math.PI * 2;
    var rr = a.r * a.verts[i];
    if (i === 0) ctx.moveTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
    else ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
  }
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
}

// ---------- HUD ----------
function bar(x, y, w, h, frac, color, label) {
  ctx.fillStyle = "rgba(10,18,38,.75)"; ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = "#1e293b"; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color; ctx.fillRect(x, y, w * clamp(frac, 0, 1), h);
  ctx.fillStyle = "#dbe7ff"; ctx.font = "700 11px 'Segoe UI', sans-serif"; ctx.textAlign = "left";
  ctx.fillText(label, x, y - 6);
}
function drawDiscoveryLog() {
  var w = 312, x = 20, lineH = 17;
  var shown = discoveryLog.slice(-6);
  var h = 30 + Math.max(1, shown.length) * lineH + 8;
  var y = H - h - 20;
  ctx.fillStyle = "rgba(6,12,28,.84)"; ctx.fillRect(x, y, w, h);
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
  bar(24, 34, 200, 13, ship.hull / maxHull(upgrades.hull), ship.hull < 30 ? "#ef4444" : "#22c55e", "HULL " + Math.ceil(ship.hull) + "/" + maxHull(upgrades.hull));
  bar(24, 66, 200, 13, ship.energy / maxEnergy(upgrades.fuel), "#38bdf8", "ENERGY " + Math.floor(ship.energy) + "/" + maxEnergy(upgrades.fuel));
  ctx.font = "700 14px 'Segoe UI', sans-serif"; ctx.textAlign = "left";
  ctx.fillStyle = "#fbbf24";
  ctx.fillText("ORE " + ship.ore + "/" + cargoCapacity(upgrades.cargo), 24, 104);
  ctx.fillStyle = "#fbbf24";
  var art = "ARTIFACTS ";
  ctx.fillText(art, 24, 126);
  for (var i = 0; i < TOTAL_ARTIFACTS; i++) {
    ctx.save(); ctx.translate(24 + ctx.measureText(art).width + 12 + i * 22, 121); ctx.rotate(Math.PI / 4);
    ctx.fillStyle = i < ship.artifacts ? "#fbbf24" : "rgba(251,191,36,.25)";
    ctx.fillRect(-5, -5, 10, 10); ctx.restore();
  }
  // objective
  ctx.textAlign = "center"; ctx.font = "700 14px 'Segoe UI', sans-serif";
  ctx.fillStyle = "rgba(219,231,255,.92)";
  var obj = ship.artifacts >= TOTAL_ARTIFACTS ? "Return to HOME BEACON" : "Recover artifacts: land on planets";
  ctx.fillText(obj, W / 2, 30);
  // timer
  var mm = Math.floor(elapsed / 60), ss = Math.floor(elapsed % 60);
  ctx.font = "600 13px 'Segoe UI', sans-serif"; ctx.fillStyle = "#8fb8ff";
  ctx.fillText(mm + ":" + (ss < 10 ? "0" : "") + ss, W / 2, 50);
  if (muted && !shotMode) { ctx.textAlign = "right"; ctx.fillText("MUTED [M]", W - 24, 30); }
  // land prompt
  if (state === "play") {
    var p = canLand();
    if (p) {
      ctx.textAlign = "center"; ctx.font = "800 17px 'Segoe UI', sans-serif"; ctx.fillStyle = "#a7f3c9";
      ctx.fillText("[E] LAND ON " + p.name, W / 2, H - 44);
    } else {
      var np = nearestPlanet();
      if (np.edgeDist < 60) {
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
  ctx.fillStyle = "rgba(6,12,28,.8)"; ctx.fillRect(mx, my, mw, mh);
  ctx.strokeStyle = "#2b4a7f"; ctx.strokeRect(mx, my, mw, mh);
  function mp(x, y) { return { x: mx + (x / WORLD + 0.5) * mw, y: my + (y / WORLD + 0.5) * mh }; }
  var b = mp(beacon.x, beacon.y);
  ctx.fillStyle = "#34d399"; ctx.beginPath(); ctx.arc(b.x, b.y, 3.5, 0, Math.PI * 2); ctx.fill();
  planets.forEach(function (p) {
    var q = mp(p.x, p.y);
    ctx.fillStyle = p.hasArtifact ? "#fbbf24" : "#64748b";
    ctx.beginPath(); ctx.arc(q.x, q.y, 4, 0, Math.PI * 2); ctx.fill();
  });
  var s = mp(ship.x, ship.y);
  ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(s.x, s.y, 3, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#4da3ff"; ctx.beginPath();
  ctx.moveTo(s.x, s.y); ctx.lineTo(s.x + Math.cos(ship.angle) * 9, s.y + Math.sin(ship.angle) * 9); ctx.stroke();
}
function drawEdgeArrows() {
  var targets = [];
  if (ship.artifacts >= TOTAL_ARTIFACTS) targets.push({ x: beacon.x, y: beacon.y, c: "#34d399", label: "BEACON" });
  else planets.forEach(function (p) { if (p.hasArtifact) targets.push({ x: p.x, y: p.y, c: "#fbbf24", label: p.name }); });
  targets.forEach(function (t) {
    var s = w2s(t.x, t.y);
    if (s.x > 40 && s.x < W - 40 && s.y > 40 && s.y < H - 40) return;
    var cx = clamp(s.x, 44, W - 44), cy = clamp(s.y, 44, H - 44);
    if (cx < 260 && cy < 160) cy = 160; // keep clear of top-left HUD
    if (cx < 360 && cy > H - 200) cy = H - 212; // keep clear of the discovery log
    var ang = Math.atan2(s.y - H / 2, s.x - W / 2);
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang);
    ctx.fillStyle = t.c;
    ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(-8, 7); ctx.lineTo(-8, -7); ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.fillStyle = t.c; ctx.font = "700 10px 'Segoe UI', sans-serif"; ctx.textAlign = "center";
    ctx.fillText(t.label + " " + Math.round(dist(ship.x, ship.y, t.x, t.y)), cx, cy + 22);
  });
}

// ---------- Frame ----------
function render() {
  ctx.fillStyle = "#04060f"; ctx.fillRect(0, 0, W, H);
  var shx = shake ? rand(-shake, shake) : 0, shy = shake ? rand(-shake, shake) : 0;
  ctx.save(); ctx.translate(shx, shy);
  // nebulas
  nebulas.forEach(function (n) {
    var s = { x: n.x - cam.x * 0.35 + W / 2, y: n.y - cam.y * 0.35 + H / 2 };
    var g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, n.r);
    g.addColorStop(0, n.c); g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(s.x, s.y, n.r, 0, Math.PI * 2); ctx.fill();
  });
  // stars
  stars.forEach(function (layer) {
    layer.arr.forEach(function (st) {
      var x = ((st.x - cam.x * layer.par) % (W + 40) + W + 40) % (W + 40) - 20;
      var y = ((st.y - cam.y * layer.par) % (H + 40) + H + 40) % (H + 40) - 20;
      var tw = 0.6 + 0.4 * Math.sin(elapsed * 2 + st.tw);
      ctx.globalAlpha = tw * layer.par;
      ctx.fillStyle = "#e0ecff";
      ctx.fillRect(x, y, st.s, st.s);
    });
  });
  ctx.globalAlpha = 1;
  // world border
  var tl = w2s(-WORLD / 2, -WORLD / 2), br = w2s(WORLD / 2, WORLD / 2);
  ctx.strokeStyle = "rgba(59,130,246,.35)"; ctx.lineWidth = 2;
  ctx.strokeRect(tl.x, tl.y, br.x - tl.x, br.y - tl.y);
  drawBeacon();
  planets.forEach(drawPlanet);
  asteroids.forEach(drawAsteroid);
  pickups.forEach(function (p) {
    var s = w2s(p.x, p.y);
    ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(elapsed * 2 + p.x);
    ctx.fillStyle = "#fbbf24"; ctx.shadowColor = "#f59e0b"; ctx.shadowBlur = 8;
    ctx.fillRect(-4, -4, 8, 8); ctx.restore();
  });
  drones.forEach(drawDrone);
  bullets.forEach(function (b) {
    var s = w2s(b.x, b.y);
    ctx.fillStyle = "#7dd3fc"; ctx.shadowColor = "#38bdf8"; ctx.shadowBlur = 8;
    ctx.beginPath(); ctx.arc(s.x, s.y, 3.2, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
  });
  enemyBullets.forEach(function (b) {
    var s = w2s(b.x, b.y);
    ctx.fillStyle = "#fb7185"; ctx.shadowColor = "#f43f5e"; ctx.shadowBlur = 8;
    ctx.beginPath(); ctx.arc(s.x, s.y, 3.4, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
  });
  particles.forEach(function (p) {
    var s = w2s(p.x, p.y);
    ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(s.x, s.y, p.size, 0, Math.PI * 2); ctx.fill();
  });
  ctx.globalAlpha = 1;
  if (state === "play" || state === "paused" || state === "end") drawShip();
  ctx.restore();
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
