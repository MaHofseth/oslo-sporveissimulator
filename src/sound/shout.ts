/** Somebody shouts in surprise: "oi", "hei", "å-å". Made up of a buzz and three resonances, as in a cartoon, and never twice the same. */
type Vowel = readonly [number, number, number];
/** The resonances of a mouth, Hz. */
const A: Vowel = [730, 1200, 2500], E: Vowel = [480, 1900, 2550], I: Vowel = [300, 2250, 3000], O: Vowel = [440, 820, 2450], AA: Vowel = [560, 900, 2450], U: Vowel = [320, 780, 2300], OE: Vowel = [480, 1450, 2300];
/** What is shouted: the vowels, how the pitch goes, as parts of the first one, and how long, seconds. */
export const WORDS: readonly { of: readonly Vowel[]; pitch: readonly number[]; long: number }[] = [
  { of: [O, I], pitch: [1, 1.45, 1.1], long: 0.34 }, { of: [E, I], pitch: [1, 1.3, 0.9], long: 0.36 }, { of: [AA, AA, U], pitch: [1.1, 1.6, 0.8], long: 0.75 }, { of: [U, AA], pitch: [0.9, 1.5, 1.2], long: 0.5 },
  { of: [A, E, I], pitch: [1, 1.35, 0.95], long: 0.45 }, { of: [OE, A], pitch: [1.2, 1.5, 0.7], long: 0.42 }, { of: [I, I, U], pitch: [1.5, 1.8, 0.9], long: 0.6 },
];
let last = -1, until = 0, said = 0;
/** `level`: 0 to 1, less with the distance. At most three at a time. */
export function shout(ctx: BaseAudioContext, to: AudioNode, level: number, random: () => number = Math.random): boolean {
  const now = ctx.currentTime; if (now > until) said = 0; if (said >= 3 || level < 0.03) return false;
  let n = Math.floor(random() * (WORDS.length - 1)); if (n >= last && last >= 0) n++; n %= WORDS.length; last = n;
  const { of, pitch, long } = WORDS[n], start = now + 0.03 + random() * 0.08, t = long * (0.85 + random() * 0.4), low = random() < 0.5, base = low ? 125 + random() * 60 : 215 + random() * 110, mouth = low ? 1 : 1.16;
  const buzz = ctx.createOscillator(), out = ctx.createGain(), each = t / Math.max(1, pitch.length - 1);
  buzz.type = 'sawtooth'; pitch.forEach((p, i) => { if (i) buzz.frequency.linearRampToValueAtTime(base * p, start + i * each); else buzz.frequency.setValueAtTime(base * p, start); });
  out.gain.setValueAtTime(0, start); out.gain.linearRampToValueAtTime(level * 0.55, start + 0.04); out.gain.setValueAtTime(level * 0.55, start + t * 0.65); out.gain.linearRampToValueAtTime(0, start + t);
  [1, 0.55, 0.22].forEach((loud, k) => {
    const f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = 'bandpass'; f.Q.value = 7 + k * 2; g.gain.value = loud;
    of.forEach((v, i) => { const at = start + (t * i) / Math.max(1, of.length - 1) * 0.8; if (i) f.frequency.linearRampToValueAtTime(v[k] * mouth, at); else f.frequency.setValueAtTime(v[k] * mouth, start); });
    buzz.connect(f).connect(g).connect(out);
  });
  out.connect(to); buzz.start(start); buzz.stop(start + t + 0.02); said++; until = Math.max(until, start + t); return true;
}
