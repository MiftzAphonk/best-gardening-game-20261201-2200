// Tiny synth sounds for Verdant Hollow: no audio files, just WebAudio oscillators.
// Every effect is a short blip or arpeggio, created on the fly.
let audioCtx = null;

function ctx() {
  if (!audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    audioCtx = new AC();
  }
  if (audioCtx.state === 'suspended') void audioCtx.resume();
  return audioCtx;
}

/** Play one soft note: a sine/triangle tone that fades out. */
function note(freq, startAt, length, type = 'sine', volume = 0.12) {
  const ac = ctx();
  if (!ac) return;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(volume, ac.currentTime + startAt);
  gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + startAt + length);
  osc.connect(gain).connect(ac.destination);
  osc.start(ac.currentTime + startAt);
  osc.stop(ac.currentTime + startAt + length + 0.05);
}

export const SOUNDS = {
  /** A soft thud of a seed going into the soil. */
  plant() { note(220, 0, 0.12, 'triangle', 0.14); note(330, 0.05, 0.1, 'sine', 0.08); },
  /** Falling water: a quick descending run. */
  water() { note(880, 0, 0.08); note(740, 0.07, 0.08); note(620, 0.14, 0.09); note(520, 0.21, 0.12); },
  /** A happy two-note pick. */
  harvest() { note(523, 0, 0.1, 'triangle', 0.14); note(784, 0.08, 0.16, 'triangle', 0.14); },
  /** Coins: a bright little arpeggio. */
  coin() { note(988, 0, 0.07); note(1319, 0.06, 0.07); note(1568, 0.12, 0.14); },
  /** A page turn for the new day. */
  day() { note(392, 0, 0.12, 'sine', 0.1); note(494, 0.1, 0.12, 'sine', 0.1); note(587, 0.2, 0.18, 'sine', 0.1); },
  /** A gentle error buzz, low and short. */
  error() { note(160, 0, 0.14, 'sawtooth', 0.05); },
  /** Uprooting: a soft rustle downwards. */
  uproot() { note(300, 0, 0.1, 'triangle', 0.1); note(210, 0.08, 0.12, 'triangle', 0.1); },
};

/** Play a named effect, unless the player muted sound. */
export function playSound(name, enabled = true) {
  if (!enabled) return;
  const fn = SOUNDS[name];
  if (fn) {
    try { fn(); } catch { /* audio is a garnish: never break the game */ }
  }
}
