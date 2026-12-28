// Test des tuiles d'Aujourd'hui : node --test tests/*.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TUILES, ids, largeur, visible, ordre, decaler, piocher } from '../tuiles.js';

test('par défaut : tout est là sauf les tuiles proposées', () => {
  assert.ok(visible('taches') && visible('n_faire'));
  assert.ok(!visible('n_fait') && !visible('g_domaines') && visible('prog') && visible('g_courbe'));
  assert.ok(visible('n_fait', { n_fait: true }) && !visible('taches', { taches: false }));
  assert.ok(visible('p:Cerveau/x.md'), 'une note épinglée est visible');
});
test('largeur : choix > défaut > demi', () => {
  assert.equal(largeur('taches'), 'f'); assert.equal(largeur('n_faire'), 'h');
  assert.equal(largeur('taches', { taches: 'h' }), 'f', 'une liste ne passe pas en demi'); assert.equal(largeur('n_faire', { n_faire: 'f' }), 'f'); assert.equal(largeur('p:a.md'), 'h');
});
test('ordre : choix d’abord, les nouvelles tuiles à la suite, épingles comprises', () => {
  const o = ordre({ ord: ['taches', 'runa'], pins: ['a.md'] });
  assert.deepEqual(o.slice(0, 2), ['taches', 'runa']);
  assert.equal(o.length, Object.keys(TUILES).length + 1); assert.equal(o.at(-1), 'p:a.md');
  assert.deepEqual(ids(), Object.keys(TUILES));
});
test('décaler : monte, descend, ne sort pas de la liste', () => {
  assert.deepEqual(decaler(['a', 'b', 'c'], 'b', -1), ['b', 'a', 'c']);
  assert.deepEqual(decaler(['a', 'b', 'c'], 'b', 1), ['a', 'c', 'b']);
  assert.deepEqual(decaler(['a', 'b'], 'a', -1), ['a', 'b']);
});
test('piocher : vide si rien, jamais la même phrase deux jours de suite', () => {
  assert.equal(piocher(undefined, 'k', '2026-12-28'), ''); assert.equal(piocher([], 'k', '2026-12-28'), '');
  const L = ['a', 'b', 'c'];
  for (let d = 1; d < 28; d++) assert.notEqual(piocher(L, 'retard', `2026-12-${String(d).padStart(2, '0')}`), piocher(L, 'retard', `2026-12-${String(d + 1).padStart(2, '0')}`));
  assert.equal(piocher(['seule'], 'k', '2026-12-28'), 'seule');
});
