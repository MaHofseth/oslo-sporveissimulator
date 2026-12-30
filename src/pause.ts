/** The menu while the game stands still: go on, the settings, somewhere else, another tram, or back to the start menu. What each of them does is up to the game. */
import './pause.css';
import { pictureOf } from './departure';
import { nameOf, VEHICLES, type Livery } from './livery';
import { say } from './words';

export interface PauseHost {
  resume(): void;
  settings(): void;
  teleport(): void;
  /** Resolves when the other tram stands there, ready to be seen. */
  swap(tram: Livery): Promise<void>;
  quit(): void;
  /** Whether one can go somewhere else just now. */
  travels(): boolean;
  /** The tram that is driven, or nothing if it cannot be changed: the fagleder has a van. */
  tram(): Livery | undefined;
  /** Any other key: the cameras work in a pause, too. True if the menu is in their way. */
  key(code: string): boolean;
}

/** An Esc this soon after the menu came is the one that brought it, ms. */
const SAME = 300;
const TRAMS = VEHICLES.flatMap((v) => v.skins).filter((s): s is { id: Livery; name: string } => s.id !== 'car');

export class PauseMenu {
  private readonly root = document.createElement('dialog');
  private since = 0;
  private busy = false;

  constructor(private readonly host: PauseHost) {
    const { root } = this;
    root.id = 'pause';
    root.addEventListener('keydown', (e) => this.key(e));
    root.addEventListener('cancel', (e) => e.preventDefault()); // Esc is read as a key
    root.addEventListener('close', () => { if (this.shown) { this.shown = false; host.resume(); } }); // the browser shut it by itself: the way back on a phone
    root.addEventListener('click', (e) => {
      const b = (e.target as Element).closest('button');
      if (!b || this.busy) return;
      if (b.value) void this.swap(b.value as Livery); else this.does[b.name]?.();
    });
  }

  private shown = false;
  /** Also while the settings lie over it. */
  get open(): boolean { return this.shown; }

  show(): void {
    if (this.shown) return;
    if (!this.root.isConnected) document.body.append(this.root);
    this.shown = true; this.since = performance.now();
    this.root.showModal();
    this.main();
  }
  hide(): void { this.shown = false; this.root.close(); }

  private readonly does: Record<string, () => void> = {
    resume: () => this.host.resume(), settings: () => this.host.settings(), teleport: () => { if (this.host.travels()) this.host.teleport(); },
    trams: () => { if (this.host.tram()) this.trams(); }, quit: () => this.host.quit(), back: () => this.main('trams'),
  };

  /** `at`: the row to begin on. */
  private main(at = 'resume'): void {
    const { host } = this, row = (name: string, text: string, key = '', on = true) => `<button type="button" name="${name}"${on ? '' : ' disabled'}><span>${say(text)}</span>${key && `<kbd>${key}</kbd>`}</button>`;
    this.root.className = '';
    this.root.innerHTML = `<h2>${say('Paused')}</h2><nav>${row('resume', 'Resume', 'P')}${row('settings', 'Settings')}${row('teleport', 'Teleport', 'G', host.travels())}${row('trams', 'Change tram', '', !!host.tram())}${row('quit', 'Quit', 'Esc')}</nav>`;
    this.root.setAttribute('aria-label', say('Paused'));
    this.root.querySelector<HTMLElement>(`[name="${at}"]`)?.focus();
  }
  private trams(): void {
    const now = this.host.tram();
    this.root.className = 'trams';
    this.root.innerHTML = `<h2>${say('Change tram')}</h2><nav>${TRAMS.map(({ id }) => `<button type="button" value="${id}"${id === now ? ' aria-current="true"' : ''}><img src="${pictureOf(id)}" alt="" draggable="false"><span>${nameOf(id)}</span></button>`).join('')}</nav><button type="button" name="back"><span>${say('Back')}</span><kbd>Esc</kbd></button>`;
    this.root.querySelector<HTMLElement>('[aria-current]')?.focus();
  }
  private async swap(tram: Livery): Promise<void> {
    if (tram === this.host.tram()) return this.host.resume();
    this.busy = true; this.root.className = 'busy';
    this.root.innerHTML = `<h2 role="status">${say('Getting the {}…', nameOf(tram))}</h2>`;
    await new Promise((done) => setTimeout(done, 60)); // or the words would not be there before the page is busy
    try { await this.host.swap(tram); } finally { this.busy = false; this.host.resume(); }
  }

  private key(e: KeyboardEvent): void {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const by = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    if (e.key === 'Escape') {
      e.preventDefault();
      if (e.repeat || this.busy || performance.now() - this.since < SAME) return;
      this.does[this.root.className === 'trams' ? 'back' : 'quit']();
    } else if (this.busy || e.repeat && !by) return;
    else if (by) {
      const all = [...this.root.querySelectorAll<HTMLElement>('button:enabled')], i = all.indexOf(document.activeElement as HTMLElement);
      all[(i + by + all.length) % all.length].focus(); e.preventDefault();
    } else if (e.code === 'KeyP') this.does.resume();
    else if (e.code === 'KeyG') this.does.teleport();
    else if (this.host.key(e.code)) this.hide();
    e.stopPropagation();
  }
}
