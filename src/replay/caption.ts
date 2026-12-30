/** What stands over the replay: that it is one, of what, and how to leave it. While it is there no key and no click gets through to the game, but for the sound's own. */
import './caption.css';

const TEXT = `<div><h2>Replay</h2><p>Storgata, 29 October 2024. A tram on line 19 left the rails and went into a shop.</p>
<small>Simplified, after report 2025/02 of the Norwegian Safety Investigation Authority. Nobody is shown.</small></div><button type="button">Skip <kbd>Esc</kbd></button>`;

export class Caption {
  private readonly root = document.createElement('section');
  constructor(private readonly skip: () => void) {
    const { root } = this; root.id = 'replay'; root.hidden = true; root.setAttribute('aria-label', 'Replay'); root.innerHTML = TEXT; document.body.append(root);
    root.querySelector('button')!.addEventListener('click', () => this.skip());
    // Keys that are let go still reach the game, or it would take them to be held down for ever.
    addEventListener('keydown', (e) => {
      if (root.hidden || e.metaKey || e.ctrlKey || e.altKey || e.code === 'KeyM' || e.key === 'Tab') return;
      if (/^(Enter|Space)$/.test(e.code) && root.contains(document.activeElement)) { e.stopImmediatePropagation(); return; } // it presses the button
      e.stopImmediatePropagation(); e.preventDefault(); if (e.key === 'Escape' && !e.repeat) this.skip();
    }, true);
  }
  show(on: boolean): void { this.root.hidden = !on; document.body.classList.toggle('replaying', on); if (!on) (document.activeElement as HTMLElement | null)?.blur?.(); }
}
