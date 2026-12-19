// node --test tests/*.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const l = src.split('\n').find(x => x.startsWith('const cptApply'));
const cptApply = new Function(`${l}; return cptApply;`)();
test('un sous-compteur ne touche jamais son parent', () => {
  const d = { compteurs: [{ id: 'p', jours: { j: 1 } }, { id: 's', parent: 'p' }] };
  cptApply(d, ['s', 'j', 1]);
  assert.equal(d.compteurs[1].jours.j, 1);
  assert.equal(d.compteurs[0].jours.j, 1);
});
