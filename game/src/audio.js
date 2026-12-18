// Tiny WebAudio synth: no audio files, just oscillators shaped into
// card snaps, hits, guards and a small lantern-chime win flourish.

let audioContext = null;

function ensureContext() {
  if (typeof window === "undefined") return null;
  if (!audioContext) {
    const Factory = window.AudioContext || window.webkitAudioContext;
    if (!Factory) return null;
    audioContext = new Factory();
  }
  if (audioContext.state === "suspended") audioContext.resume();
  return audioContext;
}

function tone({ frequency, endFrequency, seconds, type = "sine", gain = 0.12, delay = 0 }) {
  const context = ensureContext();
  if (!context) return;
  const start = context.currentTime + delay;
  const oscillator = context.createOscillator();
  const envelope = context.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, start);
  if (endFrequency) oscillator.frequency.exponentialRampToValueAtTime(endFrequency, start + seconds);
  envelope.gain.setValueAtTime(gain, start);
  envelope.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  oscillator.connect(envelope).connect(context.destination);
  oscillator.start(start);
  oscillator.stop(start + seconds + 0.02);
}

export function playCardSnap() {
  tone({ frequency: 620, endFrequency: 240, seconds: 0.09, type: "triangle", gain: 0.1 });
}

export function playHitSound() {
  tone({ frequency: 180, endFrequency: 55, seconds: 0.22, type: "sawtooth", gain: 0.14 });
  tone({ frequency: 90, endFrequency: 45, seconds: 0.28, type: "sine", gain: 0.18 });
}

export function playGuardSound() {
  tone({ frequency: 340, endFrequency: 520, seconds: 0.16, type: "sine", gain: 0.1 });
  tone({ frequency: 680, seconds: 0.12, type: "triangle", gain: 0.06, delay: 0.05 });
}

export function playComboSound() {
  [523, 659, 784].forEach((frequency, index) => {
    tone({ frequency, seconds: 0.16, type: "triangle", gain: 0.1, delay: index * 0.07 });
  });
}

export function playInterruptSound() {
  tone({ frequency: 880, endFrequency: 1320, seconds: 0.14, type: "square", gain: 0.05 });
  tone({ frequency: 220, endFrequency: 110, seconds: 0.2, type: "sawtooth", gain: 0.1, delay: 0.06 });
}

export function playWinSound() {
  [523, 659, 784, 1047, 1319].forEach((frequency, index) => {
    tone({ frequency, seconds: 0.34, type: "triangle", gain: 0.11, delay: index * 0.13 });
  });
}

export function playLoseSound() {
  [392, 330, 262, 196].forEach((frequency, index) => {
    tone({ frequency, seconds: 0.4, type: "sine", gain: 0.12, delay: index * 0.18 });
  });
}
