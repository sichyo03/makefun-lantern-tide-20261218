/* LANTERN TIDE — audio.js
   One job: sound. Tiny WebAudio synth — no audio files, works offline.
   Every cue is a few oscillators; failures are silent by design. */
(function () {
  'use strict';
  var LT = (window.LT = window.LT || {});
  var ctx = null;

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch (e) { return null; }
    return ctx;
  }

  function tone(freq, dur, type, gain, when, slideTo) {
    var ac = ensure(); if (!ac) return;
    var t = ac.currentTime + (when || 0);
    var osc = ac.createOscillator(), g = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain || 0.12, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g); g.connect(ac.destination);
    osc.start(t); osc.stop(t + dur + 0.05);
  }
  function noise(dur, gain, when) {
    var ac = ensure(); if (!ac) return;
    var t = ac.currentTime + (when || 0);
    var len = Math.floor(ac.sampleRate * dur);
    var buf = ac.createBuffer(1, len, ac.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = ac.createBufferSource(); src.buffer = buf;
    var g = ac.createGain(); g.gain.value = gain || 0.08;
    var f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900;
    src.connect(f); f.connect(g); g.connect(ac.destination);
    src.start(t);
  }

  var CUES = {
    select:    function () { tone(660, 0.08, 'triangle', 0.08); },
    deselect:  function () { tone(440, 0.08, 'triangle', 0.06); },
    deal:      function () { noise(0.12, 0.05); tone(520, 0.07, 'triangle', 0.05, 0.03); },
    play:      function () { noise(0.16, 0.1); tone(392, 0.14, 'triangle', 0.1); tone(587, 0.16, 'triangle', 0.09, 0.06); },
    combo:     function () { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, 0.18, 'triangle', 0.11, i * 0.07); }); },
    interrupt: function () { tone(1180, 0.22, 'square', 0.07, 0, 240); noise(0.2, 0.12, 0.02); },
    hurt:      function () { tone(160, 0.25, 'sawtooth', 0.1, 0, 70); noise(0.18, 0.1); },
    guard:     function () { tone(330, 0.16, 'sine', 0.12); tone(495, 0.2, 'sine', 0.09, 0.05); },
    redraw:    function () { noise(0.25, 0.07); tone(740, 0.1, 'triangle', 0.06, 0.1, 980); },
    draft:     function () { [659, 880, 1319].forEach(function (f, i) { tone(f, 0.22, 'sine', 0.11, i * 0.09); }); },
    win:       function () { [523, 659, 784, 1047, 1319].forEach(function (f, i) { tone(f, 0.4, 'triangle', 0.12, i * 0.13); }); noise(0.6, 0.03, 0.2); },
    loss:      function () { [392, 330, 262, 196].forEach(function (f, i) { tone(f, 0.45, 'sine', 0.11, i * 0.18); }); },
    error:     function () { tone(196, 0.16, 'square', 0.06); tone(185, 0.2, 'square', 0.06, 0.1); },
    click:     function () { tone(880, 0.05, 'triangle', 0.05); }
  };

  LT.sound = function (name) {
    if (LT.save && LT.save.settings && LT.save.settings.muted) return;
    try { if (CUES[name]) CUES[name](); } catch (e) { /* audio must never break a duel */ }
  };
})();
