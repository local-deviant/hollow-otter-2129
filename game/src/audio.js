// Ashen Spire — sound, synthesized, no audio files.
// One job: tiny WebAudio blips for playing cards, taking hits, winning and
// losing. Everything is an oscillator; nothing is fetched.

let ctx = null;
let muted = false;

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function audio() {
  if (muted) return null;
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq, dur, type = 'sine', gain = 0.08, when = 0) {
  const ac = audio();
  if (!ac) return;
  try {
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    const t = ac.currentTime + when;
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g).connect(ac.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  } catch {
    // Sound is garnish; a blocked AudioContext never breaks the game.
  }
}

export function playSound(name) {
  switch (name) {
    case 'card':
      tone(520, 0.07, 'triangle', 0.06);
      tone(780, 0.06, 'triangle', 0.04, 0.04);
      break;
    case 'hit':
      tone(180, 0.12, 'sawtooth', 0.07);
      tone(120, 0.14, 'square', 0.05, 0.02);
      break;
    case 'hurt':
      tone(140, 0.2, 'sawtooth', 0.09);
      tone(90, 0.25, 'square', 0.06, 0.05);
      break;
    case 'block':
      tone(320, 0.08, 'sine', 0.06);
      break;
    case 'gold':
      tone(880, 0.08, 'sine', 0.05);
      tone(1320, 0.1, 'sine', 0.05, 0.07);
      break;
    case 'win':
      [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.18, 'triangle', 0.07, i * 0.09));
      break;
    case 'lose':
      [392, 330, 262, 196].forEach((f, i) => tone(f, 0.22, 'sawtooth', 0.05, i * 0.11));
      break;
    case 'click':
      tone(660, 0.04, 'triangle', 0.04);
      break;
    default:
      break;
  }
}
