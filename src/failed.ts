/** Says on the page that the game could not be loaded. */
export function failed(e: unknown): void {
  console.error(e);
  if (!document.getElementById('failed')) document.body.insertAdjacentHTML('beforeend', '<p id="failed">Could not load Oslo. Reload to try again.</p>');
}
