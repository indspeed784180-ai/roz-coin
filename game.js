// Slots game for Premium users. Play chips only: they are never converted to coins or money.

export const SYMBOLS = [
  { id: 'cherry', ch: '🍒', name: 'Cherry', w: 30, pay3: 5 },
  { id: 'lemon', ch: '🍋', name: 'Lemon', w: 25, pay3: 8 },
  { id: 'bell', ch: '🔔', name: 'Bell', w: 18, pay3: 15 },
  { id: 'star', ch: '⭐', name: 'Star', w: 14, pay3: 25 },
  { id: 'diamond', ch: '💎', name: 'Diamond', w: 8, pay3: 40 },
  { id: 'seven', ch: '7️⃣', name: 'Seven', w: 5, pay3: 50 }
];
export const PAIR_PAY = 1;          // exactly two matching symbols return the bet
export const MAX_MULT = 50;         // firestore.rules allows at most +4,900 chips (100 x 50 - 100) per spin
const TOTAL = SYMBOLS.reduce((t, s) => t + s.w, 0);

function secureRand() {
  const c = globalThis.crypto;
  if (c && c.getRandomValues) {
    const a = new Uint32Array(1);
    c.getRandomValues(a);
    return a[0] / 4294967296;
  }
  return Math.random();
}

export function pickSymbol(r) {
  const rnd = r || secureRand;
  let x = rnd() * TOTAL;
  for (let i = 0; i < SYMBOLS.length; i++) {
    x -= SYMBOLS[i].w;
    if (x < 0) { return i; }
  }
  return SYMBOLS.length - 1;
}

export function spin(r) { return [pickSymbol(r), pickSymbol(r), pickSymbol(r)]; }

export function multiplier(res) {
  const a = res[0], b = res[1], c = res[2];
  if (a === b && b === c) { return SYMBOLS[a].pay3; }
  if (a === b || b === c || a === c) { return PAIR_PAY; }
  return 0;
}

/* ---------- sound (Web Audio, no audio files) ---------- */
export const sound = {
  on: true,
  load() { try { this.on = localStorage.getItem('datadesk.sound') !== 'off'; } catch (e) {} return this.on; },
  set(v) { this.on = !!v; try { localStorage.setItem('datadesk.sound', v ? 'on' : 'off'); } catch (e) {} }
};

let ctx = null;
function ac() {
  if (!sound.on) { return null; }
  try {
    if (!ctx) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) { return null; }
      ctx = new C();
    }
    if (ctx.state === 'suspended') { ctx.resume(); }
    return ctx;
  } catch (e) { return null; }
}
function tone(freq, start, dur, type, gain) {
  const c = ac();
  if (!c) { return; }
  const o = c.createOscillator();
  const g = c.createGain();
  const t0 = c.currentTime + start;
  o.type = type || 'sine';
  o.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain || 0.08, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g);
  g.connect(c.destination);
  o.start(t0);
  o.stop(t0 + dur + 0.02);
}

export const sfx = {
  tick() { tone(520 + Math.random() * 120, 0, 0.05, 'square', 0.03); },
  stop() { tone(180, 0, 0.12, 'triangle', 0.1); },
  win(big) {
    const notes = big ? [523, 659, 784, 1047, 1319] : [523, 659, 784];
    notes.forEach((f, i) => tone(f, i * 0.11, 0.2, 'triangle', 0.09));
  },
  lose() { tone(220, 0, 0.18, 'sine', 0.05); tone(165, 0.12, 0.22, 'sine', 0.05); },
  click() { tone(660, 0, 0.04, 'square', 0.03); }
};
