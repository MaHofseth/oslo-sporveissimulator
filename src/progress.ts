/** How much of some loading is done, 0 to 1, for whoever shows it. */
export type Told = (share: number) => void;
/** For loading that nobody watches. */
export const unseen: Told = () => {};
/** Part of a longer loading: from where to where of the whole it goes. */
export const part = (told: Told, from: number, to: number): Told => (share) => told(from + (to - from) * Math.max(0, Math.min(1, share)));
/** Never goes back, as when more turns out to be missing. */
export function onward(told: Told): Told { let most = 0; return (share) => { if (share > most) told(most = Math.min(1, share)); }; }

/** A bar that fills up, with what is loading and how many per cent of it are there. */
export class Bar {
  readonly el = document.createElement('div');
  private readonly text = document.createElement('span');
  private readonly number = document.createElement('b');
  private readonly fill = document.createElement('i');
  constructor(text = '') {
    this.el.className = 'loading';
    this.el.setAttribute('role', 'progressbar'); this.el.setAttribute('aria-valuemin', '0'); this.el.setAttribute('aria-valuemax', '100');
    const track = document.createElement('div'); track.append(this.fill);
    this.el.append(this.text, this.number, track);
    this.show(0, text);
  }
  show(share: number, text = this.text.textContent!): void {
    const done = Math.floor(Math.max(0, Math.min(1, share)) * 100 + 1e-6);
    if (this.text.textContent !== text) { this.text.textContent = text; this.el.setAttribute('aria-label', text); }
    this.number.textContent = `${done}%`; this.fill.style.width = `${done}%`; this.el.setAttribute('aria-valuenow', String(done));
  }
}
