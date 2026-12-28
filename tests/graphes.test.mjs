// Test des petits graphiques : node --test tests/*.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compter, somme, variation, pastille, courbe, barres, demi, anneau, segments } from '../graphes.js';

test('compter : une valeur par jour demandé', () => {
  assert.deepEqual(compter(['a', 'b', 'b', 'x'], ['a', 'b', 'c']), [1, 2, 0]);
  assert.equal(somme([1, 2, 3]), 6);
});
test('variation : % par rapport à avant, sans diviser par zéro', () => {
  assert.equal(variation(12, 10), 20); assert.equal(variation(5, 10), -50);
  assert.equal(variation(3, 0), 100); assert.equal(variation(0, 0), 0);
  assert.match(pastille(5, 10), /dn.*↘ 50 %/); assert.match(pastille(12, 10), /up.*↗ 20 %/);
});
test('courbe, barres, anneau : tracés valides même sans donnée', () => {
  for (const s of [courbe([0, 0, 0]), courbe([4]), barres([0, 0, 0], 1, ['a', 'b', 'c']), barres([2, 5], 0), anneau([]), anneau([{ v: 3, c: 'red' }, { v: 1, c: 'blue' }])]) {
    assert.ok(s.startsWith('<svg') && s.endsWith('</svg>')); assert.ok(!/NaN|Infinity/.test(s), s);
  }
  assert.equal((barres([1, 2, 3], 2).match(/class="fg hot"/g) || []).length, 1);
});
test('demi : 0 % sans arc, 100 % arc complet, jamais hors bornes', () => {
  assert.ok(!demi(0).includes('class="fg"')); assert.ok(demi(100).includes('M14 58A46 46 0 0 1 106 58'));
  assert.equal(demi(250), demi(100)); assert.equal(demi(-5), demi(0));
});
test('segments : arrondi, aucun total = rien', () => {
  assert.equal((segments(3, 4).match(/class="on"/g) || []).length, 3);
  assert.equal((segments(0, 0).match(/class="on"/g) || []).length, 0);
  assert.equal((segments(9, 4).match(/class="on"/g) || []).length, 4);
});
