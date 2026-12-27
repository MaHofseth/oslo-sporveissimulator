let early: AudioContext | undefined;
/** Browsers only start an audio clock in a click or key press, and the one that asks for a drive may come before the rest of the game (src/start.ts). */
export function openEarly(): void { early ??= new AudioContext(); }
/** The clock opened early, if there is one, or a new one. */
export function audioContext(): AudioContext { const ctx = early ?? new AudioContext(); early = undefined; return ctx; }
