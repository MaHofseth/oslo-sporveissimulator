/** The list of keys in the pause menu has a Norwegian word for every button the HUD can lend it. */
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { THINGS } from '../src/hands/kit';
import { known } from '../src/words';

it('every button with a key has its name in both languages', () => {
  const buttons = [...readFileSync('index.html', 'utf8').matchAll(/<button[^>]*>((?:(?!<\/button>).)*?)<kbd>/g)].map((m) => m[1].replace(/<[^>]*>/g, '').trim());
  expect(buttons.length).toBeGreaterThan(30);
  expect([...new Set([...buttons, ...THINGS.map((t) => t.use), 'Horn', 'First person', 'Mouse mode', 'Space'])].filter((name) => !known(name))).toEqual([]);
});
