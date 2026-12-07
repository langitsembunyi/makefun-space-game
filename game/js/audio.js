// NOVA DRIFT: Artifact Run — procedural sound effects.
// Every sound is synthesized with WebAudio oscillators and noise; no audio files.
// M toggles mute. The context starts on the first input, as browsers require.
"use strict";

// ---------- Audio (procedural, mutable) ----------
var audioCtx = null, muted = false, shotMode = false;
function ensureAudio() {
  if (!audioCtx) { try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { audioCtx = null; } }
  if (audioCtx && audioCtx.state === "suspended") audioCtx.resume();
}
function beep(freq, dur, type, vol, slide) {
  if (muted || !audioCtx) return;
  var t = audioCtx.currentTime;
  var o = audioCtx.createOscillator(), g = audioCtx.createGain();
  o.type = type || "square"; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), t + dur);
  g.gain.setValueAtTime(vol || 0.05, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(audioCtx.destination);
  o.start(t); o.stop(t + dur);
}
function noiseBurst(dur, vol) {
  if (muted || !audioCtx) return;
  var t = audioCtx.currentTime;
  var len = Math.floor(audioCtx.sampleRate * dur);
  var buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
  var d = buf.getChannelData(0);
  for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  var src = audioCtx.createBufferSource(); src.buffer = buf;
  var g = audioCtx.createGain(); g.gain.value = vol || 0.12;
  var f = audioCtx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 900;
  src.connect(f); f.connect(g); g.connect(audioCtx.destination); src.start(t);
}
var SFX = {
  shoot: function () { beep(880, 0.08, "square", 0.03, -500); },
  hit: function () { beep(200, 0.06, "sawtooth", 0.04, -80); },
  boom: function () { noiseBurst(0.35, 0.16); beep(90, 0.3, "sine", 0.12, -50); },
  pickup: function () { beep(660, 0.07, "sine", 0.05); setTimeout(function(){ beep(990, 0.09, "sine", 0.05); }, 60); },
  artifact: function () { [523, 659, 784, 1046].forEach(function (f, i) { setTimeout(function () { beep(f, 0.16, "sine", 0.06); }, i * 90); }); },
  scan: function () { beep(440, 0.09, "sine", 0.05); setTimeout(function(){ beep(880, 0.12, "sine", 0.05); }, 90); },
  land: function () { beep(220, 0.25, "sine", 0.06, -120); },
  upgrade: function () { beep(440, 0.1, "triangle", 0.06); setTimeout(function(){ beep(660, 0.14, "triangle", 0.06); }, 80); },
  hurt: function () { beep(140, 0.12, "sawtooth", 0.07, -60); },
  denied: function () { beep(160, 0.12, "square", 0.05); }
};
