import { readFileSync } from 'node:fs';
import { parseSync, Visitor } from 'rolldown/utils';
import { expect, it } from 'vitest';
import { THINGS } from '../src/hands/kit';
import { known, say, speak, cabHint } from '../src/words';

it('driving text has Norwegian words and passes through the translator', () => {
  const missing = new Set<string>(), namesAndUnits = ['Big Dipper', 'big dipper', 'Ikke i trafikk', 'km/h', '{} km'];
  const check = (s: string) => { if (/[a-z]/i.test(s) && !known(s) && !namesAndUnits.includes(s)) missing.add(s); };
  const html = readFileSync('index.html', 'utf8');
  for (const block of [html.split('id="hud"')[1].split('<main')[0], html.split('id="report"')[1].split('</dialog>')[0]]) {
    for (const m of block.replace(/<kbd>.*?<\/kbd>/g, '').matchAll(/>([^<>]+)<|(?:title|aria-label)="([^"]+)"/g)) check((m[1] ?? m[2]).trim());
  }
  for (const t of THINGS) [t.name, t.use, t.hint].forEach(check);
  for (const file of ['hud', 'main', 'travel', 'sim/service', 'hands/wheel', 'hands/index', 'hands/waves', 'shop/visit', 'car/fagleder', 'ride/rider', 'look']) {
    const path = `src/${file}.ts`, code = readFileSync(path, 'utf8');
    const inspect = (start: number, words: string) => {
      const before = code.slice(code.lastIndexOf('\n', start) + 1, start);
      if (/\bsay\($/.test(before) && !before.endsWith('.say(')) return check(words);
      if (!/^[A-Z][a-z]|[a-z] [a-z]|\{\} [a-z]{2}/.test(words) || /[<>#/=]|^\w+:[a-z]|^\(|^\.|px |^Key|^Arrow|^Digit|^Shift|^Control/.test(words)) return;
      if (['Escape', 'Enter', 'Backspace', 'Meta', 'Tab', 'Space', 'Esc'].includes(words) || namesAndUnits.includes(words)) return;
      // Internal diagnostics and the car's own instrument panel.
      if (/askWhat\(|askHeld\(|panel: .*tram: /.test(before)) return;
      if (words === 'End of track' && before.endsWith('o.towards === ')) return check(words);
      if (/throw new Error|reached\(|console\.|performance\./.test(before)) return;
      // These fragments are translated when the wheel or the travel dialog opens.
      if (file === 'hands/waves' || file === 'hands/wheel' && words === 'Inventory' || file === 'travel' && start < code.indexOf('  show():')) return check(words);
      missing.add(file + ': ' + words);
    };
    new Visitor({
      Literal(n) { if (typeof n.value === 'string') inspect(n.start, n.value); },
      TemplateLiteral(n) { inspect(n.start, n.quasis.map((q) => q.value.cooked).join('{}')); },
    }).visit(parseSync(path, code).program);
  }
  expect([...missing]).toEqual([]);
  try {
    speak('nb');
    expect(say('Points locked, {} m', 42)).toBe('Sporveksel låst, 42 m');
    expect(cabHint('Dør 3: lit while door 3 on the left is open')).toBe('Dør 3: lyser når dør 3 til venstre er åpen');
  } finally { speak('en'); }
  expect(say('Points locked, {} m', 42)).toBe('Points locked, 42 m');
});
